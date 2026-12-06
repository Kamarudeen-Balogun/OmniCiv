"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import dynamic from "next/dynamic";
import { loadChunk } from "@/lib/compute/chunk-loader";
// Result card loads on demand (navigation-speed fix, 2026-12-04): it only
// renders on a turn that carries a computed result, but statically importing
// it pulled the whole diagram bundle + KaTeX into the chat's first paint
// (1.7 MB First Load). dynamic() splits it into a chunk that loads when a
// result turn renders; sendText() warms it while the orchestrator answers,
// so the result paints the moment the turn lands. The load goes through
// loadChunk (pad-footing wizard crash, 2026-12-04): a chunk from the deploy
// the page loaded under is gone after the next deploy lands, so a failed
// load reloads the page once instead of throwing into the error page.
// ChatResultCard (redesign, 2026-12-04) replaces VerifiablePanel here: the
// mock's stat tiles + numbered step cards, same engine data.
const ChatResultCard = dynamic(
  () =>
    loadChunk("chat-result-card", () =>
      import("@/components/orchestrator/ChatResultCard").then((m) => m.ChatResultCard),
    ),
  { loading: () => <p className="text-sm text-muted">Loading result…</p> },
);
import { OrchestratorWakePanel } from "@/components/orchestrator/OrchestratorWakePanel";
import { createPortal } from "react-dom";
import { isOutsideTap } from "@/components/learn/modal-dismiss";
import { RecentChatsModal, type RecentChatRow } from "@/components/orchestrator/RecentChatsModal";
import { ClauseText } from "@/components/orchestrator/ClauseText";
import { PhotoPicker } from "@/components/solve-from-photo/PhotoPicker";
import { ChatComposer, type ChatComposerHandle } from "@/components/orchestrator/ChatComposer";
import { saveAnalysisAction, saveAnalysisToNewProjectAction } from "@/app/(app)/analyses/new/actions";
import { varyAndRerunAction } from "@/app/(app)/projects/[id]/analyses/[analysisId]/actions";
import {
  PHOTO_METHODS,
  photoMethod,
  photoMethodsForFollowUp,
  photoStandard,
  valuesFromExtraction,
  missingRequired,
  missingText,
  settledNoteFor,
  firstMissingParam,
  CODE_STRENGTHS,
  buildAssumedNote,
  codeLabel,
  paramLabelForCode,
  type DesignCode,
  type PhotoMethodSpec,
} from "@/lib/solve-from-photo/methods";
import {
  routeChatText,
  wantsNarration,
  wantsStandards,
} from "@/lib/orchestrator/route-text";
import type { Extraction } from "@/lib/orchestrator/extract";
import { extractStatedValues, supplementKnown } from "@/lib/orchestrator/extract-text";
import type { PickResponse, PickChoice } from "@/lib/orchestrator/pick";
import { suitabilitySuggestion, type SuitabilitySuggestion } from "@/lib/orchestrator/suitability";
import type { FollowUpAnswer } from "@/lib/orchestrator/followup";
import {
  isNarrationCitation,
  normalizeNarrationCitations,
  type NarrationCitation,
} from "@/lib/orchestrator/standards-citations";
import { postFollowUpQuestion, type FollowUpReason } from "@/lib/orchestrator/followup-client";
import {
  carryForNewCalculation,
  carryReasonForNewCalculation,
  type CarryBase,
  type CarryFollowupTurn,
} from "@/lib/orchestrator/carry";
import {
  compactTurnsForStorage,
  emptyThreadMemory,
  rebuildMemoryFromTurns,
  recordMemoryDecision,
  shouldSummariseThread,
  updateMemoryFromFollowup,
  updateMemoryFromResult,
  type ThreadMemory,
} from "@/lib/orchestrator/thread-memory";
import {
  quoteContextForOrchestrator,
  quoteFromTurn,
  resolveFollowUpAnchor,
  resolveQuoteBase,
  type QuotedTurn,
} from "@/lib/orchestrator/quote";
import {
  jumpToTurnInDocument,
  turnAnchorId,
} from "@/lib/orchestrator/jump-to-turn";
import { answerFromOnScreenResult } from "@/lib/orchestrator/on-screen-answer";
import {
  clearLocalDeletes,
  createSupabaseChatSyncDb,
  getSyncUserId,
  MAX_SYNCED_THREADS as MAX_THREADS,
  mergeCloudThreads,
  readLocalDeletes,
  recordLocalDelete,
  SYNC_DEBOUNCE_MS,
  type ChatSyncDb,
} from "@/lib/orchestrator/chat-sync";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { StandardsAnswer } from "@/lib/orchestrator/ask-standards";
import { postStandardsQuestion } from "@/lib/orchestrator/ask-standards-client";
import { diffResults, fmtNum } from "@/lib/compute/what-if";
import type { WorkedExample } from "@/lib/compute/types";
import type { UnitPreferences } from "@/lib/units";
import type { ComputeBody } from "@/lib/compute/run";

/**
 * Chat with OmniCiv — the orchestrator front door.
 *
 * ONE conversation, not separate pages: a message thread where the user
 * describes a problem in plain words, snaps a photo of a question, or asks
 * about a result they already have — and the orchestrator replies in the
 * same thread. The FEEL is chatting with an intelligent model, but the
 * model never calculates: every number comes from the engine, checked by
 * the number guard, and results render inline as cards (headline numbers,
 * worked steps, diagrams) inside the thread.
 *
 * The existing pieces become turns in this conversation:
 *  - image-solve: photo → extraction → confirm → solve is a run of turns.
 *  - voice questions: speak → Whisper transcribes → the text lands in
 *    the composer for review/edit → send runs the normal text-solve path.
 *  - method picker: describe → questions → confirm → solve is a run of turns.
 *  - conversational follow-ups: just more turns after a result turn
 *    (explain / what-if / declined, via the /follow-up endpoint).
 * Narration of a single saved analysis stays on its detail page — but a
 * result solved here can be explained in the thread too: the "Why?" chip
 * under a result turn asks the orchestrator to narrate that result's own
 * engine numbers, and the explanation lands as its own turn (with a retry
 * when the service is asleep). Narrating a whole
 * compiled report IS also a chat turn: ask in words (or tap the chip),
 * pick the report, and the explanation lands in the thread.
 *
 * The threads are kept in this browser's localStorage
 * (`omniciv:orchestrator-chats:v1`: every thread archived with its title and
 * last-updated time, "New chat" starts a fresh thread instead of deleting
 * the old one, photos stripped to the most recent two so the 5 MB quota is
 * never hit) AND synced to the cloud when the user is signed in
 * (chat-sync.ts: the `chat_threads` table, one row per thread, text only —
 * photo bytes never leave the device). On load the two sides merge into a
 * union, newest copy winning per thread; offline or signed-out the chat
 * simply stays local-only and sync resumes when back online. Saved
 * analyses are the durable record; the chat is the working conversation. A result turn offers to save into a project, and
 * follow-ups on a saved result go through the saved-analysis route; on an
 * unsaved one they go through the direct route with the thread's own
 * engine result + the body it solved with.
 *
 * Mobile-first: the composer (link + input + mic + send, one row,
 * exactly like the owner's mock, 2026-12-04) is fixed above the TabBar,
 * thumb-reachable; the thread never overflows on a narrow phone (long
 * results scroll inside their own card, tables scroll sideways). No hint
 * line, no fine print under the composer — the exact wording lives in the
 * info modal, opened from the title row.
 */

const LEGACY_STORAGE_KEY = "omniciv:orchestrator-chat:v1";
const CHATS_KEY = "omniciv:orchestrator-chats:v1";
const MAX_STORED_TURNS = 40;

/**
 * The introduction, as the assistant's first message (user, 2026-12-04):
 * the empty-chat panel is gone — every new chat opens with this as a
 * normal assistant-text turn, persisted in the thread like any message,
 * so it survives reload. The words are the old panel's greeting, kept
 * verbatim; the example prompt chips that sat under it are gone with
 * the panel (the composer placeholder says what to do).
 */
const INTRO_TEXT =
  "Hi — describe an engineering problem in plain words, or snap a photo of one. I work out which calculation it is, ask for anything missing, and the engine solves it with the full worked calculation. I never guess a number.";
const introTurn = (): Turn => ({ id: uid(), kind: "assistant-text", text: INTRO_TEXT });

type SavedRef = { projectSlug: string; projectName: string; analysisSlug: string };

/** One compiled report the chat can narrate, as the server lists it. */
export type ChatReportRef = {
  projectSlug: string;
  reportSlug: string;
  title: string;
  projectName: string;
  sections: number;
};

type ReportNarration = {
  narrative: string;
  provider: string;
  model: string | null;
  guarded: boolean;
  /** Old persisted threads hold plain strings; new ones hold the
   *  resolved {text, href} — the render path accepts both. */
  citations: NarrationCitation[];
  skipped: { label: string; reason: string }[];
};

/** One solved result's plain-language explanation, as the
 *  narrate-result route returns it. Same shape as the report narration
 *  minus the per-section skip list — a single result has no sections to
 *  skip. */
type ResultNarration = {
  narrative: string;
  provider: string;
  model: string | null;
  guarded: boolean;
  /** Old persisted threads hold plain strings; new ones hold the
   *  resolved {text, href} — the render path accepts both. */
  citations: NarrationCitation[];
};

type Retry =
  | { type: "resend"; text: string }
  | { type: "photo"; image: string; name: string; context?: string }
  | { type: "solve"; confirmTurnId: string }
  | { type: "narrate"; projectSlug: string; reportSlug: string; title: string }
  | { type: "narrate-result"; turnId: string }
  | { type: "followup"; question: string; baseTurnId?: string; quotedContext?: string | null }
  | { type: "ask-standards"; text: string };

type Turn = (
  | {
      id: string;
      kind: "user-text";
      text: string;
      /** The message this one quoted, when sent with a quote — the
       *  threaded display above the bubble, and the record that
       *  survives reload. Applies to one send only. */
      quote?: QuotedTurn;
    }
  | {
      id: string;
      kind: "user-image";
      image: string | null;
      name: string;
      /** The words the user typed alongside the photo (image+text
       *  composer) — shown under the photo as their message, and the
       *  thread title when the thread starts there. */
      text?: string;
    }
  | { id: string; kind: "assistant-text"; text: string }
  | {
      id: string;
      kind: "assistant-question";
      question: string;
      param: string;
      methodName: string;
      note?: string;
      known: { label: string; value: string; unit: string }[];
    }
  | {
      id: string;
      kind: "assistant-choice";
      choice: PickChoice;
      known: Record<string, number | string>;
      problem: string;
    }
  | {
      id: string;
      kind: "assistant-confirm";
      source: "photo" | "picker";
      specKey: string;
      values: Record<string, number | string>;
      extraction: Extraction | null;
      extractedBy: { provider: string; model: string | null } | null;
      reason?: string;
      extraAssumptions: string[];
      /** The user's design code (picker path) — code-aware labels, and
       *  passed to buildBody so multi-code methods run under it. */
      code?: DesignCode;
      /** The assumed-values note shown with the form, when any values
       *  were assumed from the code. */
      assumedNote?: string;
      /** Short region name for the assumed-values note. */
      region?: string | null;
    }
  | {
      id: string;
      kind: "assistant-result";
      example: WorkedExample;
      body: ComputeBody;
      specKey: string;
      assumptions: string[];
      saved: SavedRef | null;
      saveError?: string;
      /** The code the solve ran under (for a suitability switch). */
      code?: string;
      region?: string | null;
      /** Post-solve suitability: another footing fits these numbers better. */
      suitability?: SuitabilitySuggestion | null;
    }
  | {
      id: string;
      kind: "assistant-followup";
      baseTurnId: string;
      question: string;
      answer: FollowUpAnswer;
      /** The quoted context this question was asked with (a plain
       *  message or a follow-up answer, never a result quote) — the
       *  retry re-sends it, so a retried quoted question keeps its
       *  anchor. Null when the question had no quote. */
      quotedContext?: string | null;
    }
  | { id: string; kind: "assistant-declined"; text: string }
  | {
      id: string;
      kind: "assistant-route-only";
      /** The catalog key of the picked method (photo key when a spec
       *  exists, else the catalog slug). */
      methodKey: string;
      methodName: string;
      /** Wizard link from the catalog, null when the catalog has none. */
      href: string | null;
      reason?: string;
    }
  | { id: string; kind: "assistant-report-picker"; reports: ChatReportRef[] }
  | {
      id: string;
      kind: "assistant-narration";
      title: string;
      projectSlug: string;
      reportSlug: string;
      narration: ReportNarration;
    }
  | {
      id: string;
      kind: "assistant-result-narration";
      baseTurnId: string;
      title: string;
      narration: ResultNarration;
    }
  | {
      id: string;
      kind: "assistant-standards";
      question: string;
      answer: StandardsAnswer;
    }
  | {
      id: string;
      kind: "assistant-error";
      message: string;
      reason: FollowUpReason;
      retry: Retry | null;
    }
) & {
  /** When the turn was sent, shown under each message. Old stored turns
   *  load without one and show no time. */
  ts?: number;
};

type PickerSession = {
  problem: string;
  methodKey: string | null;
  known: Record<string, number | string>;
  asked: string[];
  question: { param: string; question: string } | null;
  /** The choice turn currently open, when a type must be picked first. */
  choice: PickChoice | null;
  /** The user's design code, resolved from their practice category. */
  code: DesignCode;
  /** Short region name for the assumed-values note. */
  region: string | null;
  /** Values assumed from the code's standards (never stated by the user). */
  assumed: Record<string, number | string>;
};

type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "error"; message: string };

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `t-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** The time a turn was sent, as the user reads it ("11:06"). */
function formatTurnTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

type StoredThread = {
  id: string;
  title: string;
  updatedAt: number;
  turns: Turn[];
  picker: PickerSession | null;
  /** Structured rolling summary of the thread (see thread-memory.ts) —
   *  the facts compaction keeps when it shrinks the stored turns. Null
   *  on legacy threads until they are rebuilt on load. */
  memory: ThreadMemory | null;
};

type StoredChats = { activeId: string | null; threads: StoredThread[] };

/** A thread's title, from its first user message (or the photo, if it started there). */
function threadTitle(turns: Turn[]): string {
  const first = turns.find(
    (t) => t.kind === "user-text" || (t.kind === "user-image" && t.text),
  );
  if (first && (first.kind === "user-text" || first.kind === "user-image")) {
    const trimmed = (first.text ?? "").trim();
    if (trimmed) return trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed;
  }
  if (turns.some((t) => t.kind === "user-image")) return "Photo question";
  return "New chat";
}

/** Keep photo data only for the most recent two images — a downscaled photo
 *  is a few hundred KB and localStorage is ~5 MB. */
function storedTurns(turns: Turn[], stripAllPhotos: boolean): Turn[] {
  const trimmed = turns.slice(-MAX_STORED_TURNS);
  if (stripAllPhotos) {
    return trimmed.map((t) => (t.kind === "user-image" ? { ...t, image: null } : t));
  }
  let imagesKept = 0;
  return [...trimmed]
    .reverse()
    .map((t) => {
      if (t.kind !== "user-image") return t;
      if (t.image && imagesKept < 2) {
        imagesKept += 1;
        return t;
      }
      return { ...t, image: null };
    })
    .reverse();
}

/** Strip leaked provider internals from a stored turn. Before the error
 *  messages were mapped to plain text, a failed solve could store the
 *  raw provider error in the thread (e.g. a LiteLLM/Groq error body) —
 *  the old "Photo question" thread still shows one. Current code never
 *  stores them; this cleans the old threads on load instead of deleting
 *  them. Only plain-message turns are touched (assistant-error and
 *  assistant-text never legitimately name a provider — provider
 *  attribution lives on the follow-up/narration turns), and only when
 *  the text matches a provider-internal marker. */
const PROVIDER_LEAK_RE =
  /\b(litellm|groq|openai|anthropic|zhipu|nvidia|openrouter|gemini)\b|api[_ ]?error|status_code|traceback|error code:?\s*\d{3}|rate[_ ]?limit|"error"\s*:/i;

const SANITIZED_ERROR_MESSAGE = "Something went wrong while solving this — try again.";

function sanitizeStoredTurn(t: Turn): Turn {
  if (t.kind === "assistant-error" && PROVIDER_LEAK_RE.test(t.message)) {
    return { ...t, message: SANITIZED_ERROR_MESSAGE };
  }
  if (t.kind === "assistant-text" && PROVIDER_LEAK_RE.test(t.text)) {
    return { ...t, text: SANITIZED_ERROR_MESSAGE };
  }
  return t;
}

/** Sanitize every stored thread, persisting the cleaned copy when
 *  anything changed (so the leak is gone for good, not just hidden). */
function sanitizeStoredChats(chats: StoredChats): StoredChats {
  let changed = false;
  const threads = chats.threads.map((thread) => {
    const turns = thread.turns.map((t) => {
      const clean = sanitizeStoredTurn(t);
      if (clean !== t) changed = true;
      return clean;
    });
    return { ...thread, turns };
  });
  const cleaned = { ...chats, threads };
  if (changed) persistChats(cleaned);
  return cleaned;
}

export function loadStoredChats(): StoredChats {
  try {
    const raw = localStorage.getItem(CHATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredChats;
      if (Array.isArray(parsed.threads)) {
        return withThreadMemory(
          sanitizeStoredChats({ activeId: parsed.activeId ?? null, threads: parsed.threads }),
        );
      }
    }
    // Migrate the old single-thread key: the one thread becomes the first
    // entry, and the old key is removed so it is never read twice.
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as { turns?: unknown; picker?: unknown };
      const turns = Array.isArray(parsed.turns) ? (parsed.turns as Turn[]) : [];
      const picker =
        parsed.picker && typeof parsed.picker === "object" ? (parsed.picker as PickerSession) : null;
      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // Non-fatal.
      }
      if (turns.length > 0 || picker) {
        const thread: StoredThread = {
          id: uid(),
          title: threadTitle(turns),
          updatedAt: Date.now(),
          turns,
          picker,
          memory: null,
        };
        const chats: StoredChats = { activeId: thread.id, threads: [thread] };
        persistChats(chats);
        return withThreadMemory(sanitizeStoredChats(chats));
      }
    }
  } catch {
    // Corrupt storage: start clean rather than breaking the chat.
  }
  return { activeId: null, threads: [] };
}

/** Give every stored thread a memory, deriving one from its turns when
 *  the field is missing (legacy threads predate it). Persists the
 *  derived copy when anything was added, so the rebuild happens once. */
function withThreadMemory(chats: StoredChats): StoredChats {
  let changed = false;
  const threads = chats.threads.map((thread) => {
    if (thread.memory) return thread;
    changed = true;
    return { ...thread, memory: rebuildMemoryFromTurns(thread.turns) };
  });
  const out = { ...chats, threads };
  if (changed) persistChats(out);
  return out;
}

export function persistChats(chats: StoredChats) {
  // GUARD (2026-12-04, thread-save race): never let an empty write
  // destroy a stored list we cannot prove is empty. No legitimate flow
  // empties a non-empty list — deleting the last thread opens a fresh
  // intro thread instead — so an empty write over a stored value that
  // is non-empty or unreadable is always a bug: a corrupt entry, or a
  // write built before the list loaded, becoming a permanent wipe.
  // An empty write is allowed only when storage is absent or already
  // parses to an empty list (first visit).
  if (chats.threads.length === 0) {
    try {
      const raw = localStorage.getItem(CHATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredChats | null;
        if (!parsed || !Array.isArray(parsed.threads) || parsed.threads.length > 0) return;
      }
    } catch {
      // Stored value is unreadable — keep it, do not overwrite.
      return;
    }
  }
  const write = (stripAllPhotos: boolean) => {
    localStorage.setItem(
      CHATS_KEY,
      JSON.stringify({
        activeId: chats.activeId,
        threads: chats.threads.slice(0, MAX_THREADS).map((t) => ({
          ...t,
          // Compaction runs on the stored copy only: past the threshold
          // the stored turns shrink (older results slimmed, old
          // follow-ups dropped) while the memory keeps their facts.
          // The live thread is untouched.
          turns: compactTurnsForStorage(
            storedTurns(t.turns, stripAllPhotos),
            t.memory ?? null,
          ),
        })),
      }),
    );
  };
  try {
    write(false);
  } catch {
    // Quota or private mode: retry with every photo stripped.
    try {
      write(true);
    } catch {
      // The thread still works in memory; it just won't survive a reload.
    }
  }
}

/**
 * The list a synchronous write must build from. State starts empty and
 * only fills in the mount effect; until it has loaded, the stored list
 * is the only truth — a write built from the empty state would
 * overwrite the stored history. After load, state is the truth (it is
 * what the persist effect writes). Exported for the jsdom regression
 * harness (intro-repro), which proves a pre-load write keeps history.
 */
export function storedChatsForWrite(
  loaded: boolean,
  activeId: string | null,
  threads: StoredThread[],
): StoredChats {
  return loaded ? { activeId, threads } : loadStoredChats();
}

/** JSON equality with a reference fast-path — the upsert compares the
 *  live thread against the stored copy, and on a load they are the
 *  same object (or the same JSON), so the common case never
 *  stringifies. The length short-circuit keeps a photo-heavy thread
 *  cheap: an appended turn changes the length before any string is
 *  built. */
function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * The thread-list upsert (timeline fix, 2026-12-05): opening an old
 * chat stamped it "just now" and moved it to the top, because the old
 * effect re-saved the open thread with `updatedAt: Date.now()` on
 * every load. A message sent or received is the only thing that
 * refreshes the timestamp and the position:
 *
 * - live content identical to the stored copy (a load, a switch, a
 *   remount) → the list is returned untouched, same reference;
 * - only the picker or the summary changed (a summary landing after
 *   an open, a picker switch) → the new values are recorded in place,
 *   position and timestamp untouched — that is bookkeeping, not a
 *   message;
 * - the turns changed (a turn sent, received, or edited) → the thread
 *   is stamped now and moved to the top, title refreshed.
 *
 * Exported for the timeline smoke (timeline-repro/harness.mts), which
 * proves the load/send cases against the real decision. The cloud
 * merge is unaffected: it writes the merged list directly and never
 * goes through this function, so newest-updatedAt-wins still holds.
 */
export function upsertThreadEntry(
  prev: StoredThread[],
  activeId: string,
  turns: Turn[],
  picker: PickerSession | null,
  memory: ThreadMemory | null,
): StoredThread[] {
  const existing = prev.find((t) => t.id === activeId);
  if (existing) {
    const sameTurns = sameJson(existing.turns, turns);
    const samePicker = sameJson(existing.picker, picker);
    const sameMemory = sameJson(existing.memory, memory);
    if (sameTurns && samePicker && sameMemory) return prev;
    if (sameTurns) {
      return prev.map((t) => (t.id === activeId ? { ...t, picker, memory } : t));
    }
  }
  const entry: StoredThread = {
    id: activeId,
    title: threadTitle(turns),
    updatedAt: Date.now(),
    turns,
    picker,
    memory,
  };
  return [entry, ...prev.filter((t) => t.id !== activeId)].slice(0, MAX_THREADS);
}

function AssistantBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
        <Icon name="sparkle" size={15} />
      </span>
      <div className="min-w-0 flex-1 space-y-2">{children}</div>
    </div>
  );
}

function TypingBubble({ label }: { label: string }) {
  return (
    <div className="flex gap-2" role="status">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
        <Icon name="sparkle" size={15} className="animate-pulse" />
      </span>
      <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
        <p className="text-sm text-muted">
          {label}{" "}
          <span className="inline-flex gap-1" aria-hidden="true">
            <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:0ms]" />
            <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:150ms]" />
            <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:300ms]" />
          </span>
        </p>
      </div>
    </div>
  );
}

export function ChatThread({
  projects,
  reports,
  unitPreferences = null,
}: {
  projects: { slug: string; name: string }[];
  reports: ChatReportRef[];
  /** The viewer's unit preferences — solved results in the thread are
   *  re-expressed in them (display only; the worked calculation keeps
   *  engine units). */
  unitPreferences?: UnitPreferences | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [picker, setPicker] = useState<PickerSession | null>(null);
  /** The message quoted in the composer, if any — shown as a chip
   *  above the input, attached to the next send only, then cleared.
   *  The sent user turn keeps its own copy (see the Turn type), so
   *  the quote survives reload; the composer never keeps one across
   *  sends. */
  const [quote, setQuote] = useState<QuotedTurn | null>(null);
  /** Quote click (user, 2026-12-04): tapping a threaded quote jumps
   *  to the quoted turn. The jumped-to turn gets a brief ring +
   *  tint so it is findable in a long thread, then the highlight
   *  clears itself — the turn is never left looking selected. */
  const [jumpedTurnId, setJumpedTurnId] = useState<string | null>(null);
  const jumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jumpToTurn = useCallback((turnId: string) => {
    // A quote from another thread has no anchor here — the helper
    // returns false and nothing happens (no jump, no error).
    if (!jumpToTurnInDocument(document, turnId)) return;
    setJumpedTurnId(turnId);
    if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
    jumpTimerRef.current = setTimeout(() => setJumpedTurnId(null), 2500);
  }, []);
  useEffect(
    () => () => {
      if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
    },
    [],
  );
  const [busy, setBusy] = useState<{ label: string } | null>(null);
  const [standardsMode, setStandardsMode] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  /** Image + text composer (user, 2026-12-04): a picked photo waits
   *  here as a pending thumbnail above the input — it is NOT sent on
   *  pick. Send carries it with the typed words in one message; the
   *  words reach the photo reader as context. Cleared on send; never
   *  persisted — a half-sent attachment does not survive a reload. */
  const [pendingPhoto, setPendingPhoto] = useState<{
    image: string;
    name: string;
  } | null>(null);
  const [recording, setRecording] = useState<{ seconds: number } | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordSecondsRef = useRef(0);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [threads, setThreads] = useState<StoredThread[]>([]);
  /** Structured rolling summary of the active thread (see
   *  thread-memory.ts) — the source the carry-over reads, and what
   *  survives compaction when the stored turns shrink. */
  const [memory, setMemory] = useState<ThreadMemory | null>(null);
  const [showRecent, setShowRecent] = useState(false);
  /** About modal (user, 2026-12-04): the development disclaimer lives
   *  behind an info icon in the sticky chat top bar and opens as a
   *  modal — it appears nowhere else in the chat. The trigger ref
   *  returns focus here when the modal closes (same pattern as the
   *  Recent button / LearnRewardsButton). */
  const [showAbout, setShowAbout] = useState(false);
  const aboutTriggerRef = useRef<HTMLButtonElement>(null);
  const aboutWasOpenRef = useRef(false);
  useEffect(() => {
    if (aboutWasOpenRef.current && !showAbout) aboutTriggerRef.current?.focus();
    aboutWasOpenRef.current = showAbout;
  }, [showAbout]);
  /** The Recent button in the sticky bar — focus returns here when the
   *  modal closes, so keyboard and screen-reader users land back where
   *  they were (same pattern as LearnRewardsButton). */
  const recentTriggerRef = useRef<HTMLButtonElement>(null);
  const recentWasOpenRef = useRef(false);
  useEffect(() => {
    if (recentWasOpenRef.current && !showRecent) recentTriggerRef.current?.focus();
    recentWasOpenRef.current = showRecent;
  }, [showRecent]);
  const [confirm, setConfirm] = useState<
    { kind: "new-chat" } | { kind: "delete-thread"; id: string; title: string } | null
  >(null);
  const [saveProject, setSaveProject] = useState(projects[0]?.slug ?? "");
  const [newProjectName, setNewProjectName] = useState("");
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({});
  const [savingVariation, setSavingVariation] = useState<string | null>(null);
  const [narratingResultId, setNarratingResultId] = useState<string | null>(null);
  /** Last confirmed inputs per method, keyed by methodKey — switching the
   *  calculation on a confirm turn stashes the current method's inputs here
   *  and restores the target method's stashed inputs, so going beam →
   *  Manning → beam brings the beam values back instead of emptying the
   *  form (shutdown-test D5). Session-only: the thread's own turns are the
   *  durable record; this is just the switch-back memory. */
  const [methodInputs, setMethodInputs] = useState<Record<string, Record<string, number | string>>>({});
  const endRef = useRef<HTMLDivElement>(null);
  /** The composer's imperative handle (focus + transcription prefill) —
   *  the draft text itself lives inside ChatComposer, never here, so a
   *  keystroke cannot re-render this thread (perf, 2026-12-04). */
  const composerRef = useRef<ChatComposerHandle>(null);
  /** Synchronous send guard: `busy` is state, so a fast double-tap can
   *  fire twice before React re-renders. The ref closes that window — a
   *  second send while one is already leaving is dropped, not queued. */
  const sendingRef = useRef(false);
  /** Guard for the lazy thread summary (below): one summarise call in
   *  flight at a time, so a burst of turns cannot stack requests. */
  const summariseInFlightRef = useRef(false);
  /** Cloud sync (owner-approved 2026-12-04): the Supabase adapter once
   *  the user is known, the debounce timer for change upserts, and
   *  whether the first merge landed — a failed first attempt (offline,
   *  signed out, table not yet applied) retries when the browser comes
   *  back online instead of giving up. All sync work is best-effort
   *  and silent: localStorage is the working copy and the chat never
   *  waits on the cloud or shows a sync error. */
  const cloudDbRef = useRef<ChatSyncDb | null>(null);
  const cloudSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cloudMergedRef = useRef(false);

  /** The cloud adapter, built once the signed-in user is known. Null
   *  when there is no browser client (env missing), no session, or the
   *  user is offline — every caller treats null as "local-only". */
  const ensureCloudDb = async (): Promise<ChatSyncDb | null> => {
    if (cloudDbRef.current) return cloudDbRef.current;
    const client = getSupabaseBrowserClient();
    if (!client) return null;
    const userId = await getSyncUserId(client);
    if (!userId) return null;
    const db = createSupabaseChatSyncDb(client, userId);
    cloudDbRef.current = db;
    return db;
  };

  /** Pull the cloud copy and merge it with this browser's list — union
   *  of both sides, newest copy winning per thread, nothing dropped on
   *  first sync. Then push the local side of the union up, and send any
   *  deletes made while offline. Idempotent: a second run merges the
   *  same rows to the same list. */
  const syncFromCloud = async () => {
    if (cloudMergedRef.current) return;
    const db = await ensureCloudDb();
    if (!db) return;
    const rows = await db.listThreads();
    if (!rows) return; // Offline, or the table is not there yet: local-only.
    const base = loadStoredChats();
    const tombstones = readLocalDeletes();
    const { merged, toPush, toDelete, staleTombstones } = mergeCloudThreads(
      base,
      rows,
      tombstones,
    );
    cloudMergedRef.current = true;
    // The merge works on the structural SyncChats shape; the cast back
    // is safe because a cloud row is a JSON round-trip of a StoredThread
    // (written by serializeThreadForCloud, turns validated as an array
    // by the adapter), and local threads pass through untouched.
    const withMemory = withThreadMemory(merged as unknown as StoredChats);
    setThreads(withMemory.threads);
    persistChats(withMemory);
    // Adopt the merged active thread into the open view when the merge
    // changed it — the cloud copy won it, or the local active thread was
    // deleted on another device. A thread edited here after load stamps
    // a newer updatedAt, so it wins instead and nothing typed is lost.
    const localActive = base.threads.find((t) => t.id === base.activeId);
    const mergedActive = withMemory.threads.find((t) => t.id === withMemory.activeId);
    if (
      mergedActive &&
      (withMemory.activeId !== base.activeId ||
        (localActive && mergedActive.updatedAt > localActive.updatedAt))
    ) {
      setActiveId(withMemory.activeId);
      setTurns(mergedActive.turns.length > 0 ? mergedActive.turns : [introTurn()]);
      setPicker(mergedActive.picker);
      setMemory(mergedActive.memory ?? rebuildMemoryFromTurns(mergedActive.turns));
    }
    // Push the local side of the union up, so a thread that only exists
    // in this browser is in the cloud before anything trims it locally.
    for (const thread of toPush) {
      await db.upsertThread(thread);
    }
    // Send deletes made while offline, then clear the tombstones that
    // landed (and the stale ones the cloud copy outgrew).
    for (const id of toDelete) {
      await db.markDeleted(id, Date.now());
    }
    clearLocalDeletes([...toDelete, ...staleTombstones]);
  };

  /** Queue a cloud upsert of the active thread after a local change.
   *  The timer reads the thread from storage when it fires, not from
   *  state, so the callback is correct even though it closes over an
   *  old render. Only the active thread ever changes locally. */
  const scheduleCloudUpsert = () => {
    if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
    cloudSyncTimerRef.current = setTimeout(() => {
      void (async () => {
        const db = await ensureCloudDb();
        if (!db) return;
        const current = loadStoredChats();
        const thread = current.threads.find((t) => t.id === current.activeId);
        if (thread) await db.upsertThread(thread);
      })();
    }, SYNC_DEBOUNCE_MS);
  };

  // Load all threads from this browser once, on mount; resume the active one.
  // A first visit (or a fresh device) starts with a new active id and the
  // introduction seeded as the thread's first message, so the thread is a
  // real thread from the start and gets archived with its first message.
  useEffect(() => {
    const stored = loadStoredChats();
    setThreads(stored.threads);
    const active =
      stored.threads.find((t) => t.id === stored.activeId) ?? stored.threads[0] ?? null;
    const id = active?.id ?? uid();
    setActiveId(id);
    // Every thread opens with the introduction as its first message — a
    // thread with no turns yet (first visit, or a legacy empty thread)
    // gets the intro seeded, and the persist effect archives it.
    const initialTurns = active && active.turns.length > 0 ? active.turns : [introTurn()];
    setTurns(initialTurns);
    setPicker(active?.picker ?? null);
    setMemory(active?.memory ?? rebuildMemoryFromTurns(initialTurns));
    setLoaded(true);
    // Cloud sync runs after the local list is on screen — the chat works
    // instantly offline, and the merge lands when the cloud answers. A
    // failed first attempt retries when the browser comes back online.
    void syncFromCloud();
    const onOnline = () => {
      void syncFromCloud();
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Upsert the active thread into the list on every change — see
  // upsertThreadEntry: a message sent or received stamps the thread
  // "now" and moves it to the top; opening a thread changes neither.
  // The guard below still skips a transient empty state; in practice
  // a live thread always has at least the intro message.
  useEffect(() => {
    if (!loaded || !activeId) return;
    if (turns.length === 0 && !picker) return;
    setThreads((prev) => upsertThreadEntry(prev, activeId, turns, picker, memory));
  }, [turns, picker, memory, loaded, activeId]);

  // Write the list to storage whenever it changes — and, debounced,
  // upsert the active thread to the cloud (best-effort, silent when
  // offline or signed out).
  useEffect(() => {
    if (!loaded) return;
    persistChats({ activeId, threads });
    scheduleCloudUpsert();
  }, [threads, activeId, loaded]);

  // Lazily summarise a long thread (orchestrator-smarts, step 2): past
  // the compaction threshold, when there is no summary or the thread
  // has grown 6 turns past the one the summary was written at, ask the
  // orchestrator for a short prose summary (decisions + questions,
  // never a number) and store it alongside the structured memory.
  // Best-effort and non-blocking: the in-flight guard stops duplicate
  // fires, a failure is ignored, and the chat never waits on it.
  useEffect(() => {
    if (!loaded || !activeId) return;
    if (!shouldSummariseThread(turns.length, memory)) return;
    if (summariseInFlightRef.current) return;
    summariseInFlightRef.current = true;
    const turnCount = turns.length;
    const recentQuestions = turns
      .filter((t): t is Extract<Turn, { kind: "user-text" }> => t.kind === "user-text")
      .slice(-3)
      .map((t) => t.text);
    const memoryForSummary = memory ?? emptyThreadMemory();
    fetch("/api/chat/summarise-thread", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ memory: memoryForSummary, recentQuestions }),
    })
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        const summary = (data as { summary?: unknown }).summary;
        if (typeof summary !== "string" || !summary.trim()) return;
        setMemory((m) => ({
          ...(m ?? emptyThreadMemory()),
          summary: summary.trim(),
          summaryTurnCount: turnCount,
        }));
      })
      .catch(() => {
        // Best-effort: the thread works fine without a summary.
      })
      .finally(() => {
        summariseInFlightRef.current = false;
      });
  }, [turns, memory, loaded, activeId]);

  // Keep the latest turn in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, busy]);

  // Stop any recording left running if the thread unmounts.
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      const rec = recorderRef.current;
      if (rec && rec.state !== "inactive") rec.stop();
      if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
    };
  }, []);

  const lastResult = [...turns].reverse().find((t) => t.kind === "assistant-result") ?? null;
  const pendingQuestion = picker?.question ?? null;

  // appendTurn is the single funnel for adding turns — every turn is
  // stamped with the time it was sent, so the thread shows when each
  // message arrived. Old stored turns load without a stamp and show none.
  const appendTurn = (turn: Turn) => setTurns((ts) => [...ts, { ...turn, ts: Date.now() }]);
  const updateTurn = (id: string, patch: Partial<Turn>) =>
    setTurns((ts) => ts.map((t) => (t.id === id ? ({ ...t, ...patch } as Turn) : t)));

  // The list in state starts empty and only fills when the mount effect
  // runs; a tap before that (fast navigation, automation) would build a
  // synchronous write from the empty state and overwrite the stored
  // history with just the new thread. Every synchronous write below
  // builds from storedChatsForWrite(), which reads through to storage
  // until the list has loaded — never from bare state. The persist
  // guard in persistChats is the backstop: even a write built from an
  // empty list cannot overwrite a stored non-empty one.

  // "New chat" archives instead of deleting: the current thread is already
  // in the list (upserted on its last change), so starting fresh only needs
  // a new active id and a thread opened with the intro message.
  const newChat = () => {
    setConfirm(null);
    const id = uid();
    const thread: StoredThread = {
      id,
      title: "New chat",
      updatedAt: Date.now(),
      turns: [introTurn()],
      picker: null,
      memory: null,
    };
    // Create the thread synchronously — in state AND in storage — not
    // only in the upsert effect: newChat used to set only the active id
    // and the turns, leaving the thread itself to the upsert effect
    // (passive: runs after paint). A navigation away before that flush
    // — browser back, fast automation — unmounts with the thread never
    // added to the list and never persisted, so on return the greeting
    // is gone (live 2026-12-04 14:34: present on first open, gone after
    // navigating away and back). The upsert/persist effects still
    // re-write the same data on the next render; this write is idempotent.
    const base = storedChatsForWrite(loaded, activeId, threads);
    const next = [thread, ...base.threads].slice(0, MAX_THREADS);
    setThreads(next);
    persistChats({ activeId: id, threads: next });
    setActiveId(id);
    setTurns(thread.turns);
    setPicker(null);
    setMemory(null);
    setShowRecent(false);
    composerRef.current?.focus();
  };

  const switchThread = (id: string) => {
    const base = storedChatsForWrite(loaded, activeId, threads);
    const target = base.threads.find((t) => t.id === id);
    if (!target || id === activeId) return;
    setActiveId(id);
    // Persist the switch synchronously (same hole as newChat): the
    // persist effect alone would lose the new active id to a fast
    // navigation away, and the return would open the previous thread.
    persistChats({ activeId: id, threads: base.threads });
    // A legacy thread with no turns yet opens with the intro, like any
    // new chat — the empty-chat panel is gone, so nothing else would show.
    setTurns(target.turns.length > 0 ? target.turns : [introTurn()]);
    setPicker(target.picker);
    setMemory(target.memory ?? rebuildMemoryFromTurns(target.turns));
    setShowRecent(false);
    composerRef.current?.focus();
  };

  const deleteThread = (id: string) => {
    setConfirm(null);
    // The delete propagates to the cloud (soft-delete) so another device
    // holding this thread drops it on its next merge instead of bringing
    // it back. The tombstone covers a delete made while offline: the
    // merge sends it when the device is back online.
    recordLocalDelete(id);
    void ensureCloudDb().then((db) => db?.markDeleted(id, Date.now()));
    const base = storedChatsForWrite(loaded, activeId, threads);
    const next = base.threads.filter((t) => t.id !== id);
    if (id === activeId) {
      // Deleting the active thread opens a fresh intro thread — create
      // it synchronously, like newChat, so a fast navigation away does
      // not resurrect the deleted thread and lose the greeting.
      const freshId = uid();
      const fresh: StoredThread = {
        id: freshId,
        title: "New chat",
        updatedAt: Date.now(),
        turns: [introTurn()],
        picker: null,
        memory: null,
      };
      const withFresh = [fresh, ...next].slice(0, MAX_THREADS);
      setThreads(withFresh);
      persistChats({ activeId: freshId, threads: withFresh });
      setActiveId(freshId);
      setTurns(fresh.turns);
      setPicker(null);
    } else {
      setThreads(next);
      persistChats({ activeId: base.activeId ?? activeId, threads: next });
    }
  };

  // The recent list includes the active thread, marked "Current" below.
  // It IS a recent chat to the user — excluding it made a user with exactly
  // one thread open Recent chats and read "No previous chats on this device
  // yet" while that chat sat directly underneath in the thread.
  const recent = threads;

  /* ---- photo flow: attach → extract → confirm turn ----

  The image turn is appended by the caller (sendText for a fresh send —
  the photo travels with the typed words as one message; runRetry
  appends nothing, the turn is already in the thread). `context` is
  the typed words, forwarded to the photo reader as the user's own
  statements; a retry carries the same context, so it is a fresh
  extraction of the same photo + notes, never a replay. */

  const extractPhoto = async (image: string, name: string, context?: string) => {
    if (busy) return;
    setAttachOpen(false);
    setBusy({ label: "Reading the photo…" });
    // Same 5 s rule as the solve path: the photo service sleeps when
    // idle, so a still-running read after 5 s is a wake-up, not a hang.
    const wakeTimer = setTimeout(() => {
      setBusy({ label: "Waking the photo service — it sleeps when idle, this can take up to a minute…" });
    }, 5000);
    try {
      const res = await fetch("/api/solve-from-photo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image, ...(context ? { context } : {}) }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        extraction?: Extraction;
        provider?: string;
        model?: string | null;
        route_only?: boolean;
        routed_method?: {
          key: string;
          name: string;
          href: string | null;
          moduleKey: string | null;
        } | null;
        /** The user's design code, resolved server-side from their
         *  practice category — the confirm form runs under it. */
        code?: string;
        error?: string;
      };
      if (!res.ok || !data.extraction) {
        const message = data.error ?? "The photo couldn't be read.";
        const reason: FollowUpReason = res.status === 503 ? "unreachable" : "other";
        appendTurn({
          id: uid(),
          kind: "assistant-error",
          message,
          reason,
          retry: { type: "photo", image, name, ...(context ? { context } : {}) },
        });
        return;
      }
      const spec = photoMethod(data.extraction.methodKey);
      if (!spec) {
        // Routable but not formable: the photo routed to a live-catalog
        // method the chat has no bulk-form spec for — offer its wizard
        // link instead of a form it cannot build (the same routeOnly
        // path the text chat's pick uses).
        if (data.route_only && data.routed_method) {
          appendTurn({
            id: uid(),
            kind: "assistant-route-only",
            methodKey: data.routed_method.key,
            methodName: data.routed_method.name,
            href: data.routed_method.href,
            reason:
              "The chat has no form for this one yet — it opens in the wizard.",
          });
          return;
        }
        const unclear = data.extraction.unclear.length > 0
          ? ` What was hard to read: ${data.extraction.unclear.join("; ")}.`
          : "";
        appendTurn({
          id: uid(),
          kind: "assistant-declined",
          text: `No recognisable method in this photo. Try a clearer photo — the whole question, straight on, well lit — or describe the problem in words instead.${unclear}`,
        });
        return;
      }
      // The photo confirm form runs under the user's own code (the
      // route resolves it from their practice category) — so a photo of
      // a BS 8110 question solves under BS 8110, with code-aware labels
      // (f_cu / f_y), exactly like the picker path. An unknown value
      // keeps the old behaviour (buildBody's EC2 default).
      const photoCode =
        data.code === "BS8110" || data.code === "ACI" || data.code === "EC2"
          ? (data.code as DesignCode)
          : undefined;
      appendTurn({
        id: uid(),
        kind: "assistant-confirm",
        source: "photo",
        specKey: spec.key,
        values: valuesFromExtraction(spec, data.extraction.parameters),
        extraction: data.extraction,
        extractedBy: { provider: data.provider ?? "unknown", model: data.model ?? null },
        extraAssumptions: [],
        ...(photoCode ? { code: photoCode } : {}),
      });
    } catch {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "The photo couldn't be read — check your connection and try again.",
        reason: "unreachable",
        retry: { type: "photo", image, name, ...(context ? { context } : {}) },
      });
    } finally {
      clearTimeout(wakeTimer);
      setBusy(null);
    }
  };

  /* ---- method-picker flow: problem → choice → bulk form → solve ----

  The bulk form appears straight after classification — every missing
  field at once, known values pre-filled, code-standard values assumed
  and labelled as assumed — instead of one question per round trip. A
  next question comes back only when a submitted answer was unclear
  (re-ask that one field). When the scenario fits a family and names no
  type, the choice comes first: the question, the options with their
  recommendations, and the choice-changing assumptions. */

  const applyPick = (data: PickResponse, problem: string, askedOverride?: string[]) => {
    const base: PickerSession = {
      problem,
      methodKey: data.methodKey ?? null,
      known: data.known,
      asked: askedOverride ?? picker?.asked ?? [],
      question: data.nextQuestion ?? null,
      choice: data.choice ?? null,
      code: data.code,
      region: data.region,
      assumed: data.assumed ?? {},
    };
    if (data.methodKey === "unknown" || (!data.methodKey && !data.choice && !data.nextQuestion && !data.complete)) {
      setPicker({ ...base, methodKey: null, question: null, choice: null });
      appendTurn({
        id: uid(),
        kind: "assistant-declined",
        text:
          data.reason ||
          `That problem doesn't match a calculation OmniCiv can run right now. The chat covers ${PHOTO_METHODS.length} calculations (${PHOTO_METHODS.map((m) => m.name).join(", ")}). For anything else, the wizard has the full catalog.`,
      });
      return;
    }
    if (data.blocked) {
      setPicker({ ...base, question: null, choice: null });
      appendTurn({
        id: uid(),
        kind: "assistant-declined",
        text: data.unclear || "This one can't be solved as described — try describing it differently.",
      });
      return;
    }
    // A type must be picked first: the choice turn, not a silent default.
    // Update in place when the choice is already open (a re-classify after
    // free text during the choice), so the thread never holds two.
    if (data.choice) {
      setPicker({ ...base, methodKey: null, question: null });
      const last = turns[turns.length - 1];
      if (last?.kind === "assistant-choice") {
        updateTurn(last.id, { choice: data.choice, known: data.known, problem });
      } else {
        appendTurn({ id: uid(), kind: "assistant-choice", choice: data.choice, known: data.known, problem });
      }
      return;
    }
    const spec = data.methodKey ? photoMethod(data.methodKey) : null;
    // Routable but not formable: the catalog knows this method, the
    // chat has no bulk-form spec for it — offer its wizard link
    // instead of a form it cannot build. A routeOnly pick is never a
    // fake complete: complete is false and missing is [] by contract.
    if (data.routeOnly && data.methodKey) {
      setPicker({ ...base, question: null, choice: null });
      appendTurn({
        id: uid(),
        kind: "assistant-route-only",
        methodKey: data.methodKey,
        methodName: data.methodName ?? data.methodKey,
        href: data.href ?? null,
        reason: data.reason || undefined,
      });
      return;
    }
    if (!spec) {
      // No question, not complete, not blocked: the orchestrator gave
      // nothing to act on — say so rather than stalling silently.
      setPicker(base);
      appendTurn({
        id: uid(),
        kind: "assistant-text",
        text: "I couldn't get further with that — try describing the problem again with the numbers you know.",
      });
      return;
    }
    // An unclear answer re-asks just that one field, exactly as before —
    // the one case where a single question is still right.
    if (data.nextQuestion) {
      setPicker(base);
      appendTurn({
        id: uid(),
        kind: "assistant-question",
        question: data.nextQuestion.question,
        param: data.nextQuestion.param,
        methodName: spec.name,
        note: data.unclear || undefined,
        known: Object.entries(data.known).map(([k, v]) => {
          const param = spec.params.find((p) => p.name === k);
          return {
            label: param ? paramLabelForCode(k, param.label, data.code) : k,
            value: String(v),
            unit: param?.unit ?? "",
          };
        }),
      });
      return;
    }
    // Otherwise the bulk form: every missing field at once, known values
    // pre-filled, code-standard values assumed (labelled as assumed,
    // editable). `question` points at the first missing parameter so a
    // value typed in the composer lands in the form.
    //
    // D2: the picker's `known` is only what the orchestrator's model
    // extracted — a small free model can miss numbers the question
    // states plainly ("10 kN/m", "40 kN at 4 m"). The deterministic
    // text extraction fills what the question states and the model
    // missed; a stated value always beats an assumed one, and the
    // model's values are never overridden. `firstMissing` skips a
    // parameter the extraction just filled, so the question and the
    // form never disagree.
    const supplemented = supplementKnown(spec, problem, data.known, data.assumed ?? {});
    const known2 = supplemented.known;
    const assumed2 = supplemented.assumed;
    const firstMissing =
      data.missing.find((m) => known2[m.param] === undefined && assumed2[m.param] === undefined)
        ?.param ?? null;
    setPicker({ ...base, question: firstMissing ? { param: firstMissing, question: "" } : null, assumed: assumed2 });
    const assumedNote = buildAssumedNote(data.code, data.region, assumed2, PHOTO_METHODS, spec.key);
    const freshValues = valuesFromExtraction(
      spec,
      Object.entries({ ...known2, ...assumed2 }).map(([name, value]) => ({ name, value })),
    );
    const last = turns[turns.length - 1];
    if (last?.kind === "assistant-confirm" && last.specKey === spec.key && last.source === "picker") {
      // The form is already open (a value typed in the composer while it
      // was open): merge the newly known values in, keeping anything
      // already typed into the form — the form is the source of truth.
      // Supplemented values (D2) ride along so an assumed default can
      // never clobber a value the question stated.
      updateTurn(last.id, {
        values: { ...last.values, ...known2, ...assumed2 },
        code: data.code,
        assumedNote: assumedNote || undefined,
        region: data.region,
      });
    } else {
      appendTurn({
        id: uid(),
        kind: "assistant-confirm",
        source: "picker",
        specKey: spec.key,
        values: freshValues,
        extraction: null,
        extractedBy: null,
        reason: data.reason || undefined,
        extraAssumptions: [],
        code: data.code,
        assumedNote: assumedNote || undefined,
        region: data.region,
      });
    }
  };

  /** The choice turn: pick a type, or go with the recommendation. The
   *  bulk form for the chosen type opens with the known values carried
   *  over and the code-standard values assumed (labelled as assumed). */
  const chooseChoice = (turnId: string, methodKey: string) => {
    const turn = turns.find((t) => t.id === turnId && t.kind === "assistant-choice");
    if (!turn || turn.kind !== "assistant-choice" || busy) return;
    const spec = photoMethod(methodKey);
    if (!spec) {
      // A routed candidate with no bulk-form spec: open its wizard
      // link instead of a form the chat cannot build. No link, no
      // action — the choice stays open rather than failing silently.
      const option = turn.choice.options.find((o) => o.methodKey === methodKey);
      if (option?.href) router.push(option.href as Route);
      return;
    }
    const code = picker?.code ?? "EC2";
    const strengths = CODE_STRENGTHS[code];
    // D2: the choice turn's `known` is empty on the low-confidence path
    // (the web never asked the orchestrator to extract there), so the
    // form opened with only the code defaults. The deterministic
    // extraction reads the numbers straight from the question text the
    // choice turn kept — and a stated value is never left as an
    // assumption, so the code defaults below are only built for what
    // the question truly did not state.
    const known2 = { ...turn.known, ...extractStatedValues(spec, turn.problem, turn.known) };
    const assumed: Record<string, number | string> = {};
    for (const p of spec.params) {
      if (p.codeDefault && known2[p.name] === undefined) {
        assumed[p.name] = p.name === "fck" ? strengths.fck : strengths.fyk;
      }
    }
    const assumedNote = buildAssumedNote(code, picker?.region ?? null, assumed, PHOTO_METHODS, spec.key);
    const values = valuesFromExtraction(
      spec,
      Object.entries({ ...known2, ...assumed }).map(([name, value]) => ({ name, value })),
    );
    // The first still-missing parameter, group-aware (a flexure section
    // needs steel OR a design moment — the question points at the first
    // of the pair, and the form shows both). Same order as
    // missingRequired, so the question and the form never disagree.
    const firstMissing = firstMissingParam(spec, values);
    setPicker((p) =>
      p
        ? {
            ...p,
            methodKey: spec.key,
            known: { ...known2, ...assumed },
            choice: null,
            question: firstMissing ? { param: firstMissing, question: "" } : null,
            assumed,
          }
        : p,
    );
    setMemory((m) =>
      recordMemoryDecision(m ?? rebuildMemoryFromTurns(turns), {
        kind: "choice",
        text: `Picked ${spec.name} from the ${turn.choice.family} choice.`,
      }),
    );
    appendTurn({
      id: uid(),
      kind: "assistant-confirm",
      source: "picker",
      specKey: spec.key,
      values,
      extraction: null,
      extractedBy: null,
      reason: undefined,
      extraAssumptions: [],
      code,
      assumedNote: assumedNote || undefined,
      region: picker?.region ?? null,
    });
  };

  /** The suitability switch: after a solve, another footing fits the
   *  numbers better — open its form with the carried values, nothing to
   *  retype. Values the switch carries are confirmed, not assumed; only
   *  code-standard values the carry lacks are assumed. A follow-up that
   *  starts a new calculation reuses this with a reason override naming
   *  the carried values. */
  const switchToMethod = (
    turnId: string,
    target: string,
    carry: Record<string, number | string>,
    reasonOverride?: string,
  ) => {
    const base = turns.find((t) => t.id === turnId && t.kind === "assistant-result");
    if (!base || base.kind !== "assistant-result" || busy) return;
    const spec = photoMethod(target);
    if (!spec) return;
    const code = (base.code ?? "EC2") as DesignCode;
    const strengths = CODE_STRENGTHS[code];
    const assumed: Record<string, number | string> = {};
    for (const p of spec.params) {
      if (p.codeDefault && carry[p.name] === undefined) {
        assumed[p.name] = p.name === "fck" ? strengths.fck : strengths.fyk;
      }
    }
    const assumedNote = buildAssumedNote(code, base.region ?? picker?.region ?? null, assumed, PHOTO_METHODS, spec.key);
    const values = valuesFromExtraction(
      spec,
      Object.entries({ ...carry, ...assumed }).map(([name, value]) => ({ name, value })),
    );
    // The first still-missing parameter, group-aware (a flexure section
    // needs steel OR a design moment — the question points at the first
    // of the pair, and the form shows both). Same order as
    // missingRequired, so the question and the form never disagree.
    const firstMissing = firstMissingParam(spec, values);
    const session: PickerSession = {
      problem: base.example.title,
      methodKey: spec.key,
      known: { ...carry, ...assumed },
      asked: [],
      question: firstMissing ? { param: firstMissing, question: "" } : null,
      choice: null,
      code,
      region: base.region ?? picker?.region ?? null,
      assumed,
    };
    setPicker(session);
    setMemory((m) =>
      recordMemoryDecision(m ?? rebuildMemoryFromTurns(turns), {
        kind: "switch",
        text: `Switched from ${photoMethod(base.specKey)?.name ?? "the previous calculation"} to ${spec.name}.`,
      }),
    );
    appendTurn({
      id: uid(),
      kind: "assistant-confirm",
      source: "picker",
      specKey: spec.key,
      values,
      extraction: null,
      extractedBy: null,
      reason:
        reasonOverride ??
        `Switched from ${photoMethod(base.specKey)?.name ?? "the previous footing"} — the values you already entered are carried over; fill in what is still missing.`,
      extraAssumptions: [],
      code,
      assumedNote: assumedNote || undefined,
      region: session.region,
    });
  };

  const submitProblem = async (problem: string) => {
    setBusy({ label: "Finding the right calculation…" });
    try {
      const res = await fetch("/api/method-picker", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          problem,
          ...(memory ? { thread_memory: memory } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as PickResponse & { error?: string };
      if (!res.ok || data.error) {
        appendTurn({
          id: uid(),
          kind: "assistant-error",
          message: data.error ?? "The problem couldn't be read.",
          reason: res.status === 503 ? "unreachable" : "other",
          retry: { type: "resend", text: problem },
        });
        return;
      }
      applyPick(data, problem);
    } catch {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "The problem couldn't be read — check your connection and try again.",
        reason: "unreachable",
        retry: { type: "resend", text: problem },
      });
    } finally {
      setBusy(null);
    }
  };

  const submitAnswer = async (answer: string, paramOverride?: string) => {
    // paramOverride answers a parameter with no question open — the
    // bare-value rescue in route-text (a bare value typed while a form
    // is still open, after a diverted question). The question is set
    // in the session first so the state stays consistent if the pick
    // call fails and the answer is still pending.
    const q = paramOverride
      ? { param: paramOverride, question: "" }
      : picker?.question;
    if (!picker || !q || !picker.methodKey) return;
    setBusy({ label: "Reading your answer…" });
    try {
      const res = await fetch("/api/method-picker", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          problem: picker.problem,
          methodKey: picker.methodKey,
          known: picker.known,
          questionParam: q.param,
          answer,
          asked: picker.asked,
          ...(memory ? { thread_memory: memory } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as PickResponse & { error?: string };
      if (!res.ok || data.error) {
        appendTurn({
          id: uid(),
          kind: "assistant-error",
          message: data.error ?? "The answer couldn't be read.",
          reason: res.status === 503 ? "unreachable" : "other",
          retry: { type: "resend", text: answer },
        });
        return;
      }
      const asked = picker.asked.includes(q.param) ? picker.asked : [...picker.asked, q.param];
      setPicker((p) => (p ? { ...p, asked, question: q } : p));
      applyPick(data, picker.problem, asked);
    } catch {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "The answer couldn't be read — check your connection and try again.",
        reason: "unreachable",
        retry: { type: "resend", text: answer },
      });
    } finally {
      setBusy(null);
    }
  };

  /* ---- solve: confirm turn → result turn ---- */

  const solveConfirm = async (turnId: string) => {
    const turn = turns.find((t) => t.id === turnId && t.kind === "assistant-confirm");
    if (!turn || turn.kind !== "assistant-confirm" || busy) return;
    const spec = photoMethod(turn.specKey);
    if (!spec) return;
    const missing = missingRequired(spec, turn.values);
    const extra = spec.extraCheck?.(turn.values) ?? null;
    if (missing.length > 0 || extra) return;
    // Multi-code methods run under the user's code (the picker path);
    // single-code methods and the photo path keep their fixed code.
    const body = spec.buildBody(turn.values, photoStandard(spec), turn.code);
    if (!body) {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "Those inputs don't form a complete calculation — check the missing values above.",
        reason: "other",
        retry: null,
      });
      return;
    }
    setBusy({ label: "Solving with the engine…" });
    // A warm engine answers in under a second; if this is still running
    // after 5 s the engine was asleep and is booting — say so, so the user
    // waits instead of tapping Try again. The server retries the call
    // itself (see runComputeInputs); this is only the label.
    const wakeTimer = setTimeout(() => {
      setBusy({ label: "Waking the engine — it sleeps when idle, this can take up to a minute…" });
    }, 5000);
    try {
      const res = await fetch("/api/compute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`compute route ${res.status}`);
      const data = await res.json();
      if (data.source === "engine" && data.example) {
        const assumptions = [
          ...(turn.extraction?.assumptions ?? []),
          ...turn.extraAssumptions,
        ];
        const example = data.example as WorkedExample;
        // The code the solve ran under: the picker's code, the method's
        // fixed code, or the RC family's default (flexure EC2, the rest
        // BS 8110) — only used for a suitability switch afterwards.
        const resultCode =
          turn.code ?? spec.code ?? (spec.key === "rc-beam-flexure" ? "EC2" : "BS8110");
        // Fold the solved result into the thread memory — the structured
        // rolling summary the carry-over reads, and what survives
        // compaction when the stored turns shrink.
        setMemory((m) =>
          updateMemoryFromResult(m ?? rebuildMemoryFromTurns(turns), {
            body,
            example,
            specKey: spec.key,
            values: { ...turn.values },
            code: resultCode,
            region: turn.region ?? null,
            assumed: { ...(picker?.assumed ?? {}) },
          }),
        );
        // The solve closes the picker session: the question that
        // pointed at the first missing parameter is answered, and the
        // thread leaves answer-mode. Without this, the session (with
        // its pending question) survives the result, and the next
        // free-text message is fed to the method-picker as an answer
        // for a parameter that is already solved (live failure
        // 2026-12-04: "Why is V_Rd what it is?" was swallowed as an
        // answer for "effective depth d"). Only the session for the
        // method just solved is cleared — solving an older form must
        // not drop a newer session for a different method. The form
        // itself stays open as a turn, and the thread memory keeps the
        // solved values.
        if (picker?.methodKey === spec.key) setPicker(null);
        appendTurn({
          id: uid(),
          kind: "assistant-result",
          example,
          body,
          specKey: spec.key,
          assumptions,
          saved: null,
          code: resultCode,
          region: turn.region ?? null,
          // Post-solve suitability, from the engine's own outputs: when
          // these numbers point to a different footing fitting better,
          // the result says so and offers the switch with values carried.
          suitability: suitabilitySuggestion(spec.key, example, turn.values),
        });
      } else {
        const message =
          (data.unavailable as { message?: string } | null)?.message ??
          "The compute engine couldn't be reached, so these inputs weren't calculated.";
        appendTurn({
          id: uid(),
          kind: "assistant-error",
          message,
          reason: "other",
          retry: { type: "solve", confirmTurnId: turnId },
        });
      }
    } catch {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "Couldn't reach OmniCiv to run this calculation. Check your connection and try again.",
        reason: "other",
        retry: { type: "solve", confirmTurnId: turnId },
      });
    } finally {
      clearTimeout(wakeTimer);
      setBusy(null);
    }
  };

  /* ---- follow-ups: more turns after a result ----

  /**
   * Ask about a result. The base is the result the question is ABOUT:
   * an explicit base turn (the retry of a follow-up), the quoted
   * result when the question was sent with a quote, else the latest
   * result on screen. A quote on a plain message or a follow-up answer
   * travels as quoted context alongside the question — a separate
   * field, never part of the question — so the orchestrator's
   * code-first routing rules see only the question itself.
   */
  const askAboutResult = async (
    question: string,
    opts: {
      quote?: QuotedTurn | null;
      baseTurnId?: string;
      quotedContext?: string | null;
    } = {},
  ) => {
    // The anchor is the numbers the question is ABOUT: the latest
    // what-if variation when the thread's newest numbers are a
    // variation, else the latest result — unless a quote or a retry
    // names another one (resolveFollowUpAnchor). The result turn stays
    // the thread link and the switch base; the EXAMPLE and BODY are
    // the anchor's, so a why-question after a d-500 variation explains
    // V_Rd 129.15, not the base 118.78 — and a quoted old result
    // explains THAT result, not the latest one.
    const anchor = resolveFollowUpAnchor(turns, {
      quote: opts.quote ?? null,
      baseTurnId: opts.baseTurnId,
    });
    const base = anchor
      ? turns.find((t) => t.id === anchor.resultTurn.id && t.kind === "assistant-result") ?? null
      : null;
    if (!anchor || !base || base.kind !== "assistant-result") return;
    const quotedContext =
      opts.quotedContext ?? quoteContextForOrchestrator(opts.quote ?? null);
    setBusy({ label: "Asking the orchestrator…" });
    // The orchestrator sleeps on the free tier too — if this is still
    // running after 5 s it is booting, so say so, like the solve path
    // does for the engine. The label is the only change; the request
    // itself retries once server-side (attemptWithOneRetry).
    const wakeTimer = setTimeout(() => {
      setBusy({ label: "Waking the orchestrator — it sleeps when idle, this can take up to a minute…" });
    }, 5000);
    try {
      let answer: FollowUpAnswer;
      const directBody = {
        compute_result: anchor.example,
        body: anchor.body,
        question,
        current_method_key: base.specKey,
        ...(quotedContext ? { quoted_context: quotedContext } : {}),
        ...(anchor.quotedResult ? { quoted_result: true } : {}),
        ...(anchor.vary ? { vary: anchor.vary } : {}),
        ...(memory ? { thread_memory: memory } : {}),
      };
      if (anchor.isVariation) {
        // A variation on a saved result still answers on the direct
        // route: the saved route re-fetches the stored analysis and
        // would answer about the base, not the variation.
        answer = await postFollowUpQuestion("/api/chat/follow-up", directBody);
      } else if (base.saved) {
        try {
          // Saved results answer through the stored analysis — but a
          // saved link can go stale (the analysis was deleted, or saved
          // under a project this workspace can no longer resolve), and
          // the re-run (failure 2, 2026-12-02) showed the follow-up
          // failing twice with "Analysis not found." while the result
          // sat directly above the question. Fall back to the direct
          // route, which answers from the result already on screen.
          answer = await postFollowUpQuestion("/api/analyses/follow-up", {
            projectSlug: base.saved.projectSlug,
            analysisSlug: base.saved.analysisSlug,
            question,
            current_method_key: base.specKey,
            ...(quotedContext ? { quoted_context: quotedContext } : {}),
            ...(anchor.quotedResult ? { quoted_result: true } : {}),
            ...(memory ? { thread_memory: memory } : {}),
          });
        } catch (e) {
          const msg = e instanceof Error ? e.message : "";
          if (!msg.toLowerCase().includes("not found")) throw e;
          answer = await postFollowUpQuestion("/api/chat/follow-up", directBody);
        }
      } else {
        answer = await postFollowUpQuestion("/api/chat/follow-up", directBody);
      }
      if (!answer.answer.trim()) {
        // An empty answer is never a valid follow-up turn — the
        // orchestrator answered without words (live failure 2026-12-04:
        // what-if engine failures came back 200 with an empty answer).
        // Show the honest error with a retry instead of a silent empty
        // bubble. The server and client now throw on `unavailable`
        // before this point; this is the backstop for any caller that
        // still returns an empty answer.
        appendTurn({
          id: uid(),
          kind: "assistant-error",
          message: "The follow-up service couldn't answer this question — try again.",
          reason: "other",
          retry: { type: "resend", text: question },
        });
        return;
      }
      // A follow-up that asks for a DIFFERENT calculation opens that
      // calculation's bulk form with the thread's values carried over —
      // it is not an answer turn. The carry reads the thread memory
      // first (the saved result's own inputs for the section, the
      // latest headline for the demand) and falls back to the turns
      // after the base result. Two scopes keep it honest:
      //   - only follow-ups ON this base are its variations: a
      //     variation on a LATER result (the d-500 shear variation
      //     after a quoted beam result) must not shadow the base's own
      //     numbers when the carry reads the latest example;
      //   - the memory describes the LATEST result, so for a quoted
      //     older base the carry reads the base's own turns only —
      //     the latest result's headline (a shear V_Rd, no V_max)
      //     must not stand in for the quoted beam's V_max 60.
      if (answer.kind === "new_calculation") {
        const target = photoMethod(answer.methodKey);
        if (target) {
          const followupTurns: CarryFollowupTurn[] = turns
            .slice(turns.findIndex((t) => t.id === base.id) + 1)
            .filter((t): t is Extract<Turn, { kind: "assistant-followup" }> => t.kind === "assistant-followup" && t.baseTurnId === base.id);
          const carryMemory = base.id === lastResult?.id ? memory : null;
          // Earlier results in the thread, in thread order, NOT including
          // the base — the flexure → shear pair reads the thread's latest
          // shear demand on the quoted beam from these (a beam result's
          // V_max, or a shear result's V_Ed input). Only results up to
          // the base count: a later result's demand must never stand in
          // for the quoted beam's own (the item-8 rule, other direction).
          const priorResults: CarryBase[] = turns
            .slice(0, turns.findIndex((t) => t.id === base.id))
            .filter((t): t is Extract<Turn, { kind: "assistant-result" }> => t.kind === "assistant-result")
            .map((t) => ({ body: t.body, example: t.example, specKey: t.specKey }));
          const carry = carryForNewCalculation(
            { body: base.body, example: base.example, specKey: base.specKey },
            target.key,
            followupTurns,
            carryMemory,
            priorResults,
          );
          const reason =
            carryReasonForNewCalculation(
              { body: base.body, example: base.example, specKey: base.specKey },
              target.key,
              followupTurns,
              carry,
              carryMemory,
              priorResults,
            ) ?? answer.answer;
          switchToMethod(base.id, target.key, carry, reason);
          return;
        }
        // Defensive backstop — the orchestrator validates the key, so
        // this should not happen; ask which check instead of guessing.
        appendTurn({
          id: uid(),
          kind: "assistant-declined",
          text:
            answer.answer ||
            "That asks for a different calculation — say which check you want and I'll open it.",
        });
        return;
      }
      setMemory((m) =>
        updateMemoryFromFollowup(m ?? rebuildMemoryFromTurns(turns), { answer }),
      );
      appendTurn({
        id: uid(),
        kind: "assistant-followup",
        baseTurnId: base.id,
        question,
        answer,
        ...(quotedContext ? { quotedContext } : {}),
      });
    } catch (e) {
      // Last resort: answer from the result already on screen, using
      // the engine's own worked step — no orchestrator, no re-run, no
      // invented numbers. Only when the question names a result in this
      // calculation; otherwise the error below stands, honestly. The
      // on-screen numbers are the ANCHOR's (a variation's, when the
      // question was about one), not the base result's.
      const onScreen = answerFromOnScreenResult(question, anchor.example);
      if (onScreen) {
        const fallbackAnswer: FollowUpAnswer = {
          kind: "explain",
          answer: onScreen,
          provider: "on-screen result",
          model: null,
          guarded: true,
          citations: [],
          change: null,
          variant: null,
          methodKey: null,
        };
        setMemory((m) =>
          updateMemoryFromFollowup(m ?? rebuildMemoryFromTurns(turns), {
            answer: fallbackAnswer,
          }),
        );
        appendTurn({
          id: uid(),
          kind: "assistant-followup",
          baseTurnId: base.id,
          question,
          answer: fallbackAnswer,
          ...(quotedContext ? { quotedContext } : {}),
        });
        return;
      }
      const err = e as Error & { reason?: FollowUpReason };
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: err.message || "The follow-up service could not answer this question.",
        reason: err.reason ?? "other",
        retry: { type: "resend", text: question },
      });
    } finally {
      clearTimeout(wakeTimer);
      setBusy(null);
    }
  };

  /* ---- report narration: a whole compiled report, in the thread ---- */

  const startNarration = () => {
    if (busy) return;
    if (reports.length === 0) {
      appendTurn({
        id: uid(),
        kind: "assistant-declined",
        text: "You have no compiled reports yet — compile one from a project's Reports tab, then ask me to explain it here.",
      });
      return;
    }
    appendTurn({ id: uid(), kind: "assistant-report-picker", reports });
  };

  const narrateReport = async (projectSlug: string, reportSlug: string, title: string) => {
    if (busy) return;
    setBusy({ label: "Explaining the report…" });
    try {
      const res = await fetch("/api/reports/narrate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projectSlug, reportSlug }),
      });
      const data = (await res.json().catch(() => ({}))) as ReportNarration & { error?: string };
      if (!res.ok || typeof data.narrative !== "string" || !data.narrative) {
        appendTurn({
          id: uid(),
          kind: "assistant-error",
          message: data.error ?? "The report couldn't be explained.",
          reason: res.status === 503 ? "unreachable" : "other",
          retry: { type: "narrate", projectSlug, reportSlug, title },
        });
        return;
      }
      appendTurn({
        id: uid(),
        kind: "assistant-narration",
        title,
        projectSlug,
        reportSlug,
        narration: {
          narrative: data.narrative,
          provider: data.provider ?? "template",
          model: data.model ?? null,
          guarded: data.guarded === true,
          citations: Array.isArray(data.citations)
            ? data.citations.filter(isNarrationCitation)
            : [],
          skipped: Array.isArray(data.skipped)
            ? data.skipped.filter(
                (s): s is { label: string; reason: string } =>
                  typeof s === "object" &&
                  s !== null &&
                  typeof (s as { label?: unknown }).label === "string" &&
                  typeof (s as { reason?: unknown }).reason === "string",
              )
            : [],
        },
      });
    } catch {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "The report couldn't be explained — check your connection and try again.",
        reason: "unreachable",
        retry: { type: "narrate", projectSlug, reportSlug, title },
      });
    } finally {
      setBusy(null);
    }
  };

  /* ---- result narration: explain one solved result, in the thread ---- */

  /** The chip under a result turn. Posts the turn's own engine result —
   *  the server produced it in the solve step — to the narrate-result
   *  route; the explanation lands as its own turn, linked to the result
   *  by baseTurnId, so the chip hides once a result has been explained.
   *  The narration is never stored server-side. On failure the error
   *  turn carries a retry for this same result, so a wake-up (free tier
   *  asleep) is one tap, not a lost thread. */
  const narrateResult = async (turnId: string) => {
    if (busy) return;
    const base = turns.find((t) => t.id === turnId && t.kind === "assistant-result");
    if (!base || base.kind !== "assistant-result") return;
    setBusy({ label: "Explaining this result…" });
    setNarratingResultId(turnId);
    try {
      const res = await fetch("/api/chat/narrate-result", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ example: base.example }),
      });
      const data = (await res.json().catch(() => ({}))) as ResultNarration & { error?: string };
      if (!res.ok || typeof data.narrative !== "string" || !data.narrative) {
        appendTurn({
          id: uid(),
          kind: "assistant-error",
          message: data.error ?? "This result couldn't be explained.",
          reason: res.status === 503 ? "unreachable" : "other",
          retry: { type: "narrate-result", turnId },
        });
        return;
      }
      appendTurn({
        id: uid(),
        kind: "assistant-result-narration",
        baseTurnId: turnId,
        title: base.example.title,
        narration: {
          narrative: data.narrative,
          provider: data.provider ?? "template",
          model: data.model ?? null,
          guarded: data.guarded === true,
          citations: Array.isArray(data.citations)
            ? data.citations.filter(isNarrationCitation)
            : [],
        },
      });
    } catch {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "This result couldn't be explained — check your connection and try again.",
        reason: "unreachable",
        retry: { type: "narrate-result", turnId },
      });
    } finally {
      setBusy(null);
      setNarratingResultId(null);
    }
  };

  /* ---- ask the standards: a question about the library, in the thread ---- */

  const askStandardsFlow = async (question: string) => {
    if (busy) return;
    setBusy({ label: "Asking the standards…" });
    try {
      const answer = await postStandardsQuestion(question);
      appendTurn({ id: uid(), kind: "assistant-standards", question, answer });
    } catch (e) {
      const err = e as Error & { reason?: FollowUpReason };
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: err.message ?? "The standards service could not answer this question.",
        reason: err.reason ?? "other",
        retry: { type: "ask-standards", text: question },
      });
    } finally {
      setBusy(null);
    }
  };

  /* ---- routing: one input, four kinds of turn ----

  The decision lives in lib/orchestrator/route-text (pure, proved in
  the chat-route-text smoke) — this is only the dispatch. In
  particular: while a question is pending, a message that is not an
  answer to it (a what-if, a why/how question, a different
  calculation) is diverted to the follow-up path and the question is
  abandoned, instead of being fed to the method-picker as an answer
  (live failure 2026-12-04: "Why is V_Rd what it is?" was swallowed
  as an answer for the pending "effective depth d" question). */

  const routeText = async (text: string, q?: QuotedTurn | null) => {
    const wasStandards = standardsMode;
    setStandardsMode(false);
    // The open session's first missing parameter, for the bare-value
    // rescue: a bare value typed with no question pending but a form
    // still open answers it (see route-text.ts).
    const openSpec = picker?.methodKey ? photoMethod(picker.methodKey) : null;
    const openValues = openSpec
      ? valuesFromExtraction(
          openSpec,
          Object.entries(picker?.known ?? {}).map(([name, value]) => ({ name, value })),
        )
      : null;
    const openFirstMissing =
      openSpec && openValues
        ? openSpec.params.find(
            (p) => p.required && (openValues[p.name] === undefined || openValues[p.name] === ""),
          )?.name ?? null
        : null;
    // The result the message is ABOUT: the quoted result when the send
    // carries a quote (a result quote anchors on itself, a follow-up
    // quote on its base result, a text quote on the latest result),
    // else the latest result on screen. The router matches what-ifs
    // against THIS result's parameters, not the latest one's.
    // resolveQuoteBase only ever returns a result turn, but the type
    // cannot prove it — narrow explicitly.
    const anchorRaw = q ? resolveQuoteBase(turns, q) : lastResult;
    const anchor =
      anchorRaw && anchorRaw.kind === "assistant-result" ? anchorRaw : null;
    const lastSpec = anchor ? photoMethod(anchor.specKey) : null;
    const route = routeChatText(text, {
      choiceOpen: Boolean(picker?.choice),
      // The open choice's options, in display order — the router
      // needs them to tell a different method from the offered ones.
      choiceOptions: picker?.choice?.options ?? null,
      pendingParam: pendingQuestion?.param ?? null,
      lastResultMethodKey: anchor?.specKey ?? null,
      lastResultParams: lastSpec
        ? lastSpec.params.map((p) => ({ key: p.name, label: p.label }))
        : [],
      // The methods list membership and keywords do not depend on the
      // code (photoMethodsForPick maps every method for any code), so
      // the session code — or EC2 when there is no session — is enough.
      methods: photoMethodsForFollowUp(picker?.code ?? "EC2"),
      standardsMode: wasStandards,
      openSessionMethodKey: picker?.methodKey ?? null,
      openSessionFirstMissing: openFirstMissing,
      quoteAttached: q !== null && q !== undefined,
    });
    if (route.abandonQuestion) {
      // A non-answer abandoned the pending question — clear it so the
      // thread leaves answer-mode. The form itself stays open, and its
      // fields are still editable; only the composer stops treating
      // the next message as the answer.
      setPicker((p) => (p ? { ...p, question: null } : p));
    }
    if ((route.kind === "problem" || route.kind === "choice-note") && route.abandonChoice) {
      // A message that replaced the problem (or rejected the list)
      // closes the choice in the session, so the next message is
      // routed fresh instead of re-classified against it. The choice
      // turn stays in the thread and its buttons still work.
      setPicker((p) => (p ? { ...p, choice: null } : p));
    }
    switch (route.kind) {
      case "narration":
        startNarration();
        return;
      case "standards":
        await askStandardsFlow(text);
        return;
      case "choice-note":
        // A local answer about the open choice (the ranking) or a
        // dismissal of it — composed in route-text from the choice
        // itself, no model call, no invented values.
        appendTurn({ id: uid(), kind: "assistant-text", text: route.text });
        return;
      case "choice":
        // Free text while a type is being picked enriches the problem and
        // re-classifies it — the choice updates, or the form appears when
        // the type is now stated. The known values are in the problem text
        // itself (they were extracted from it), so they survive the re-read.
        await submitProblem(`${picker?.problem ?? ""} — ${text}`);
        return;
      case "answer":
        await submitAnswer(text, route.param);
        return;
      case "followup":
        await askAboutResult(text, { quote: q ?? null });
        return;
      case "problem":
        await submitProblem(text);
        return;
    }
  };

  /* ---- voice questions: record, transcribe, review in the composer ---- */

  const MAX_RECORD_SECONDS = 120;

  const stopRecordingTimer = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  };

  const stopRecording = (cancel: boolean) => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    stopRecordingTimer();
    setRecording(null);
    if (!recorder) return;
    if (cancel) {
      // Discard: detach the handler so no transcription runs.
      recorder.onstop = null;
      recordChunksRef.current = [];
    }
    if (recorder.state !== "inactive") recorder.stop();
  };

  const transcribeRecording = async (blob: Blob, mimeType: string) => {
    setBusy({ label: "Transcribing…" });
    try {
      const ext = mimeType.includes("mp4") || mimeType.includes("m4a")
        ? "m4a"
        : mimeType.includes("ogg")
          ? "ogg"
          : "webm";
      const form = new FormData();
      form.append("audio", blob, `question.${ext}`);
      const res = await fetch("/api/chat/transcribe", { method: "POST", body: form });
      const body = (await res.json().catch(() => ({}))) as { text?: unknown; error?: unknown };
      if (!res.ok || typeof body.text !== "string" || !body.text.trim()) {
        throw new Error(
          typeof body.error === "string" && body.error
            ? body.error
            : "The recording couldn't be transcribed. Try again, or type the question in instead.",
        );
      }
      // The transcript lands in the composer for review/edit — the
      // composer owns the draft, so it goes in through its handle
      // (which resizes and focuses), never through thread state.
      composerRef.current?.setValue(body.text.trim());
    } catch (e) {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message:
          e instanceof Error
            ? e.message
            : "The recording couldn't be transcribed. Try again, or type the question in instead.",
        reason: "other",
        retry: null,
      });
    } finally {
      setBusy(null);
    }
  };

  const startRecording = async () => {
    if (busy || recording) return;
    if (
      typeof window === "undefined" ||
      !("MediaRecorder" in window) ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message: "This browser can't record audio here — type the question instead.",
        reason: "other",
        retry: null,
      });
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      appendTurn({
        id: uid(),
        kind: "assistant-error",
        message:
          name === "NotAllowedError"
            ? "Microphone permission is off — allow it in the browser, or type the question instead."
            : name === "NotFoundError"
              ? "No microphone was found on this device — type the question instead."
              : "The microphone couldn't be started — type the question instead.",
        reason: "other",
        retry: null,
      });
      return;
    }
    const mimeType =
      ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => {
        try {
          return MediaRecorder.isTypeSupported(t);
        } catch {
          return false;
        }
      }) ?? "";
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    recordChunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) recordChunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(recordChunksRef.current, {
        type: recorder.mimeType || "audio/webm",
      });
      if (blob.size > 0) void transcribeRecording(blob, recorder.mimeType || "audio/webm");
    };
    recorderRef.current = recorder;
    recorder.start(250);
    recordSecondsRef.current = 0;
    setRecording({ seconds: 0 });
    recordTimerRef.current = setInterval(() => {
      recordSecondsRef.current += 1;
      setRecording({ seconds: recordSecondsRef.current });
      if (recordSecondsRef.current >= MAX_RECORD_SECONDS) stopRecording(false);
    }, 1000);
  };

  /**
   * Send the composer's draft (perf, 2026-12-04): the text arrives as an
   * argument — the draft lives in ChatComposer, never in this component's
   * state, so a keystroke cannot re-render the thread. Returns true when
   * the send was accepted (the composer clears its draft); false keeps
   * the text (empty, busy, or the double-send guard).
   */
  const sendText = (text: string): boolean => {
    const trimmed = text.trim();
    const photo = pendingPhoto;
    // A pending photo is a send on its own: text is optional when one
    // is attached, and the typed words travel with it as context.
    if ((!trimmed && !photo) || busy || sendingRef.current) return false;
    sendingRef.current = true;
    // Warm the result card's chunk while the orchestrator answers (see the
    // dynamic() import above): a result turn renders the moment it lands.
    // Through loadChunk (pad-footing wizard crash, 2026-12-04) so a stale
    // chunk recovers with one reload instead of an unhandled rejection.
    void loadChunk("chat-result-card", () => import("@/components/orchestrator/ChatResultCard"));
    // The quote applies to this send only: the sent turn keeps its own
    // copy (threaded display above the bubble, survives reload), and
    // the composer clears it the moment the message leaves — the next
    // message without a quote goes back to the latest result. A photo
    // send is a new problem, not a question about a result, so the
    // quote is cleared but not attached to the image turn.
    const q = quote;
    setQuote(null);
    setPendingPhoto(null);
    if (photo) {
      // ONE message carrying both: the photo turn keeps the typed words
      // as its text, and the same words reach the photo reader as
      // context — the extraction sees the user's assumptions, not a
      // second, separate message.
      appendTurn({
        id: uid(),
        kind: "user-image",
        image: photo.image,
        name: photo.name,
        ...(trimmed ? { text: trimmed } : {}),
      });
      void extractPhoto(photo.image, photo.name, trimmed || undefined).finally(() => {
        sendingRef.current = false;
      });
    } else {
      appendTurn({ id: uid(), kind: "user-text", text: trimmed, ...(q ? { quote: q } : {}) });
      void routeText(trimmed, q).finally(() => {
        sendingRef.current = false;
      });
    }
    return true;
  };

  /**
   * Stable callbacks for the memoized composer (perf, 2026-12-04): these
   * identities never change, so ChatComposer's memo holds across thread
   * re-renders — a turn arriving or the recording timer ticking skips
   * the composer, and the draft survives. The ref always points at the
   * latest sendText / startRecording / stopRecording, so a send still
   * sees current busy/quote state; it is refreshed in an effect, never
   * during render.
   */
  const composerCallbacksRef = useRef({ sendText, startRecording, stopRecording });
  useEffect(() => {
    composerCallbacksRef.current = { sendText, startRecording, stopRecording };
  });
  const handleComposerSend = useCallback(
    (text: string) => composerCallbacksRef.current.sendText(text),
    [],
  );
  const handleComposerToggleAttach = useCallback(
    () => setAttachOpen((o) => !o),
    [],
  );
  const handleComposerStartRecording = useCallback(
    () => void composerCallbacksRef.current.startRecording(),
    [],
  );
  const handleComposerStopRecording = useCallback(
    (save: boolean) => composerCallbacksRef.current.stopRecording(save),
    [],
  );

  const runRetry = (retry: Retry) => {
    // No busy guard here meant a double-click could double-fire the retry
    // (two /api/method-picker calls, duplicate assistant turns) — every
    // other chat path already returns early while busy.
    if (busy) return;
    if (retry.type === "photo") {
      void extractPhoto(retry.image, retry.name, retry.context);
    } else if (retry.type === "solve") {
      void solveConfirm(retry.confirmTurnId);
    } else if (retry.type === "narrate") {
      void narrateReport(retry.projectSlug, retry.reportSlug, retry.title);
    } else if (retry.type === "narrate-result") {
      void narrateResult(retry.turnId);
    } else if (retry.type === "followup") {
      // Re-ask the same follow-up against the same saved/on-screen result —
      // the one-tap retry on a guarded (plain-summary) follow-up answer.
      // askAboutResult re-resolves the base result, so the retry is a fresh
      // orchestrator call, not a replay of the rejected draft. The question
      // is appended as the user's own turn first: the follow-up turn no
      // longer prints it as a heading, so without this the retry would
      // answer a question the thread never shows. The retry keeps the
      // follow-up's base and quoted context, so a retried quoted
      // question keeps its anchor.
      appendTurn({ id: uid(), kind: "user-text", text: retry.question });
      void askAboutResult(retry.question, {
        baseTurnId: retry.baseTurnId,
        quotedContext: retry.quotedContext ?? null,
      });
    } else if (retry.type === "ask-standards") {
      void askStandardsFlow(retry.text);
    } else {
      void routeText(retry.text);
    }
  };

  /**
   * A quick chip under a result (redesign, 2026-12-04) — the mock's
   * "Change an input" / "Different check" row ("Why?" is narration,
   * handled by onNarrateResult). Sends the matching follow-up as the
   * user's own turn, quoted on the result the chip sits under, so the
   * question is asked about THIS result, not the latest one — the same
   * anchor a manual quote gives. The sent text is the question itself,
   * so the thread reads like the user asked it. Mirrors the normal send:
   * one send at a time, busy-guarded.
   */
  const sendResultChip = (turnId: string, chip: "change" | "different") => {
    if (busy || sendingRef.current) return;
    const base = turns.find((t) => t.id === turnId && t.kind === "assistant-result");
    if (!base || base.kind !== "assistant-result") return;
    const text =
      chip === "change"
        ? "How do I change an input on this result?"
        : "What other checks can you do on this?";
    sendingRef.current = true;
    const q = quoteFromTurn(base);
    appendTurn({ id: uid(), kind: "user-text", text, quote: q });
    void routeText(text, q).finally(() => {
      sendingRef.current = false;
    });
  };

  /* ---- save a result / save a variation ---- */

  const saveResult = async (turnId: string) => {
    const turn = turns.find((t) => t.id === turnId && t.kind === "assistant-result");
    if (!turn || turn.kind !== "assistant-result" || saveStates[turnId]?.kind === "saving") return;
    setSaveStates((s) => ({ ...s, [turnId]: { kind: "saving" } }));
    const res =
      projects.length > 0
        ? await saveAnalysisAction({ projectSlug: saveProject, body: turn.body })
        : await saveAnalysisToNewProjectAction({ name: newProjectName.trim(), body: turn.body });
    if (res.ok) {
      // Name the project in the saved state: the save defaults to the
      // first project in the list, which is not necessarily the one the
      // user is working in — a bare "Saved." left them hunting through
      // the wrong project's list for an analysis that was never there.
      const projectName =
        projects.find((p) => p.slug === res.projectSlug)?.name ??
        (projects.length === 0 ? newProjectName.trim() : res.projectSlug);
      updateTurn(turnId, { saved: { projectSlug: res.projectSlug, projectName, analysisSlug: res.slug }, saveError: undefined });
      setSaveStates((s) => ({ ...s, [turnId]: { kind: "idle" } }));
    } else {
      updateTurn(turnId, { saveError: res.error });
      setSaveStates((s) => ({ ...s, [turnId]: { kind: "error", message: res.error } }));
    }
  };

  const saveVariation = async (turn: Extract<Turn, { kind: "assistant-followup" }>) => {
    const change = turn.answer.change;
    const base = turns.find((t) => t.id === turn.baseTurnId && t.kind === "assistant-result");
    if (!change || !base || base.kind !== "assistant-result" || !base.saved || savingVariation) return;
    setSavingVariation(turn.id);
    try {
      const res = await varyAndRerunAction({
        projectSlug: base.saved.projectSlug,
        analysisSlug: base.saved.analysisSlug,
        inputKey: change.key,
        newValue: change.newValue,
      });
      if (!res.ok) {
        toast.error("Variation didn't save", res.error);
        return;
      }
      toast.success("Variation saved", "Re-run complete — comparing against the baseline.");
      router.push(`/projects/${res.projectSlug}/analyses/${res.slug}` as Route);
    } finally {
      setSavingVariation(null);
    }
  };

  /* ---- confirm-turn editing ---- */

  const setConfirmValue = (turnId: string, name: string, raw: string) => {
    const n = Number(raw);
    setTurns((ts) =>
      ts.map((t) =>
        t.id === turnId && t.kind === "assistant-confirm"
          ? {
              ...t,
              values: {
                ...t.values,
                [name]: raw.trim() === "" ? "" : Number.isFinite(n) ? n : t.values[name],
              },
            }
          : t,
      ),
    );
  };

  const setConfirmTextValue = (turnId: string, name: string, value: string) => {
    setTurns((ts) =>
      ts.map((t) =>
        t.id === turnId && t.kind === "assistant-confirm"
          ? { ...t, values: { ...t.values, [name]: value } }
          : t,
      ),
    );
  };

  const changeConfirmMethod = (turnId: string, key: string) => {
    const next = photoMethod(key);
    if (!next) return;
    const current = turns.find((t) => t.id === turnId && t.kind === "assistant-confirm");
    if (!current || current.kind !== "assistant-confirm" || current.specKey === next.key) return;
    // Stash the method being left, so switching back restores its confirmed
    // inputs (including edits typed into this form) instead of emptying it.
    const stash = { ...methodInputs, [current.specKey]: { ...current.values } };
    setMethodInputs(stash);
    const saved = stash[next.key];
    setTurns((ts) =>
      ts.map((t) => {
        if (t.id !== turnId || t.kind !== "assistant-confirm") return t;
        const fresh = valuesFromExtraction(next, t.extraction?.parameters ?? []);
        const merged = { ...fresh };
        for (const p of next.params) {
          // Prefer the stashed inputs for this method (they carry the user's
          // confirmed values and edits); fall back to same-named values
          // already on the form, as before.
          if (saved?.[p.name] !== undefined && saved[p.name] !== "") {
            merged[p.name] = saved[p.name];
          } else if (t.values[p.name] !== undefined && t.values[p.name] !== "") {
            merged[p.name] = t.values[p.name];
          }
        }
        return { ...t, specKey: next.key, values: merged };
      }),
    );
  };

  const addAssumption = (turnId: string, text: string) => {
    setTurns((ts) =>
      ts.map((t) =>
        t.id === turnId && t.kind === "assistant-confirm"
          ? { ...t, extraAssumptions: [...t.extraAssumptions, text] }
          : t,
      ),
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
      {/* Title row — the mock's top bar (2026-12-04, corrected 12:47
          WAT): left the info icon (fine-print modal), centre the
          latest result's name ("Beam check · Simply supported, UDL" —
          the result's own title, or the thread title when there is no
          result yet), right the clock (recent chats) and plus (new
          chat) — icons ONLY, no words, all 44px.
          Full-bleed: the bar breaks out of every inset above it — the
          root's px-4/pt-6 AND the AppShell main's p-4 (sm:p-6, lg:p-8)
          — so its background meets the screen edges on a phone and
          sits flush under the 56px app header, with no side gaps. The
          bar is sticky at top-14 (under the header) while scrolling. */}
      <div className="sticky top-14 z-20 -mx-8 -mt-10 mb-5 border-b border-border bg-surface px-4 py-2 sm:-mx-12 sm:-mt-12 sm:px-6 lg:-mx-14 lg:-mt-14">
        <div className="flex items-center gap-1">
          <button
            ref={aboutTriggerRef}
            type="button"
            onClick={() => setShowAbout(true)}
            className="btn btn-ghost grid h-11 w-11 shrink-0 place-items-center !px-0"
            aria-label="About this assistant"
            aria-haspopup="dialog"
            aria-expanded={showAbout}
            aria-controls="about-assistant-dialog"
          >
            <Icon name="info" size={18} />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-6">
            {lastResult?.example.title ?? threadTitle(turns)}
          </h1>
          <button
            ref={recentTriggerRef}
            type="button"
            onClick={() => setShowRecent(true)}
            disabled={busy !== null}
            className="btn btn-ghost grid h-11 w-11 shrink-0 place-items-center !px-0 disabled:opacity-40"
            aria-label="Recent chats"
            aria-haspopup="dialog"
            aria-expanded={showRecent}
            aria-controls="recent-chats-dialog"
          >
            <Icon name="clock" size={18} />
          </button>
          <button
            type="button"
            onClick={() => setConfirm({ kind: "new-chat" })}
            disabled={turns.length === 0 || busy !== null}
            className="btn btn-ghost grid h-11 w-11 shrink-0 place-items-center !px-0 disabled:opacity-40"
            aria-label="New chat"
          >
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>
      <RecentChatsModal
        open={showRecent}
        onClose={() => setShowRecent(false)}
        threads={
          recent.map((t) => ({
            id: t.id,
            title: t.title,
            updatedAt: t.updatedAt,
            messageCount: t.turns.length,
            isCurrent: t.id === activeId,
          })) satisfies RecentChatRow[]
        }
        onSelect={(id) => (id === activeId ? setShowRecent(false) : switchThread(id))}
        onDeleteRequest={(id, title) => {
          // The modal closes first — the shared ConfirmDialog never
          // stacks under it.
          setShowRecent(false);
          setConfirm({ kind: "delete-thread", id, title });
        }}
      />
      <AboutAssistantModal open={showAbout} onClose={() => setShowAbout(false)} />
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm?.kind === "new-chat") newChat();
          else if (confirm?.kind === "delete-thread") deleteThread(confirm.id);
        }}
        title={confirm?.kind === "delete-thread" ? "Delete this chat?" : "Start a new chat?"}
        description={
          confirm?.kind === "delete-thread"
            ? `“${confirm.title}” will be removed from this device. Saved analyses are kept.`
            : "Your current thread is kept under Recent chats. Saved analyses are kept."
        }
        confirmLabel={confirm?.kind === "delete-thread" ? "Delete chat" : "Start new chat"}
        busyLabel={confirm?.kind === "delete-thread" ? "Deleting…" : "Starting…"}
        tone={confirm?.kind === "delete-thread" ? "danger" : "primary"}
      />

      {/* The thread — pb clears the fixed composer + TabBar below. */}
      <div className="space-y-5 pb-40 lg:pb-36">
        {turns.map((turn) => (
          <div
            key={turn.id}
            id={turnAnchorId(turn.id)}
            className={
              // Quote click (user, 2026-12-04): the anchor the jump
              // scrolls to — scroll-mt-32 clears the sticky top bar
              // (56px header + ~57px title bar) so the jumped-to
              // turn lands below it on a phone. The ring + tint mark
              // the jumped-to turn briefly; neither shifts layout.
              jumpedTurnId === turn.id
                ? "scroll-mt-32 rounded-lg bg-primary/5 ring-2 ring-primary/70"
                : "scroll-mt-32"
            }
          >
            <ThreadTurn
              turn={turn}
              turns={turns}
              busy={busy !== null}
              saveProject={saveProject}
              setSaveProject={setSaveProject}
              newProjectName={newProjectName}
              setNewProjectName={setNewProjectName}
              saveState={saveStates[turn.id] ?? { kind: "idle" }}
              projects={projects}
              unitPreferences={unitPreferences}
              onSolve={solveConfirm}
              onSave={saveResult}
              onSaveVariation={saveVariation}
              savingVariation={savingVariation}
              onNarrateResult={narrateResult}
              narratingResultId={narratingResultId}
              onResultChip={sendResultChip}
              onPickReport={(ps, rs, t) => void narrateReport(ps, rs, t)}
              onSetValue={setConfirmValue}
              onSetTextValue={setConfirmTextValue}
              onChangeMethod={changeConfirmMethod}
              onAddAssumption={addAssumption}
              onChooseChoice={chooseChoice}
              onSwitchMethod={switchToMethod}
              onRetry={runRetry}
              onFocusInput={() => composerRef.current?.focus()}
              onJumpToTurn={jumpToTurn}
            />
            {turn.ts ? (
              <p
                className={`mt-1 text-[11px] text-faint ${
                  turn.kind.startsWith("user-") ? "text-right" : "pl-9 text-left"
                }`}
              >
                {formatTurnTime(turn.ts)}
              </p>
            ) : null}
            {/* Quote this message (user, 2026-12-04): every turn gets
                the reply action, so the next message can be asked
                about THAT turn instead of the latest result. The
                button is a 44px target (h-11) with a small visual —
                the hit area, not the text, is what is 44px. Quoting
                only arms the composer; nothing is sent until the user
                types and sends. */}
            <button
              type="button"
              onClick={() => {
                setQuote(quoteFromTurn(turn));
                composerRef.current?.focus();
              }}
              disabled={busy !== null}
              aria-label="Quote this message"
              className={`flex h-11 w-fit items-center gap-1 px-2 text-xs text-faint hover:text-primary disabled:opacity-40 ${
                turn.kind.startsWith("user-") ? "ml-auto" : "pl-9"
              }`}
            >
              <Icon name="reply" size={14} />
              Quote
            </button>
          </div>
        ))}

        {busy ? <TypingBubble label={busy.label} /> : null}
        {/* scroll-mb: scrollIntoView(block:"end") aligns this marker with the
            viewport's bottom edge — exactly where the fixed composer + TabBar
            sit. Without the margin the latest turn (and the "working"
            bubble) slid UNDER the composer while the orchestrator worked
            (2026-12-01); the pb-40 below protects only a manual scroll to
            the page bottom. 160px clears the ~114px of fixed chrome (58px
            one-row composer + 56px TabBar) with slack for an attached quote
            chip. */}
        <div ref={endRef} className="scroll-mb-40" />
      </div>

      {/* Composer — fixed above the TabBar on phones, at the bottom on desktop.
          One compact row on phones (user, 2026-12-04): input + Send only,
          ~58px tall — the hint line is gone (the placeholder already says
          what to do) and mic / photo live behind one "+" button that opens
          a small sheet above the composer. The development disclaimer lives
          behind the info icon in the sticky top bar (modal, 2026-12-04) —
          it appears nowhere under the composer. Desktop keeps the hint and
          the mic / upload buttons exactly as before. The nav-press Send
          pattern (pointerdown freeze, no layout shift under the finger) is
          untouched. */}
      <div className="fixed inset-x-0 z-30 border-t border-border bg-surface bottom-[calc(56px+env(safe-area-inset-bottom))] lg:bottom-0">
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-2 pt-1.5 sm:px-6">
          {attachOpen ? (
            <div className="mb-1.5">
              <PhotoPicker
                // Image + text composer (user, 2026-12-04): picking a
                // photo only STAGES it — the thumbnail sits above the
                // input until Send, so the user can type the
                // assumptions with it. Nothing is read until the send.
                onPhoto={(dataUrl, name) => {
                  setPendingPhoto({ image: dataUrl, name });
                  setAttachOpen(false);
                }}
                photoChosen={pendingPhoto !== null}
                onError={(message) =>
                  appendTurn({
                    id: uid(),
                    kind: "assistant-error",
                    message,
                    reason: "other",
                    retry: null,
                  })
                }
                disabled={busy !== null}
              />
              <p className="mt-1 text-[11px] text-faint">
                The photo is read for extraction only — it is never stored.
              </p>
            </div>
          ) : null}
          {recording ? (
            <p className="mb-1 flex items-center gap-2 text-[11px] leading-tight text-faint">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-danger" />
              Recording {Math.floor(recording.seconds / 60)}:
              {String(recording.seconds % 60).padStart(2, "0")} — tap the square to
              stop
              <button
                type="button"
                onClick={() => stopRecording(true)}
                className="font-semibold text-primary underline underline-offset-2"
              >
                Cancel
              </button>
            </p>
          ) : null}
          {/* Quoted message (user, 2026-12-04): the message the next
              send is asked about. Compact — one truncated line, author,
              dismiss X — and it applies to one send only: sendText
              clears it the moment the message leaves. The composer
              stays fully usable while a quote is attached. */}
          {quote ? (
            <div className="mb-1.5 flex items-center gap-2 rounded-lg border border-border bg-surface-2 py-1 pl-3 pr-1">
              <Icon name="reply" size={14} className="shrink-0 text-faint" />
              {/* Quote click (user, 2026-12-04): tapping the quoted
                  text jumps to the quoted turn; the X beside it still
                  removes the quote. A quote from another thread has
                  no anchor here — the tap then does nothing. */}
              <button
                type="button"
                onClick={() => jumpToTurn(quote.turnId)}
                aria-label="Jump to quoted message"
                title="Tap to jump to the quoted message"
                className="min-w-0 flex-1 cursor-pointer truncate text-left text-xs text-muted"
              >
                <span className="font-medium text-text">
                  {quote.author === "you" ? "You" : "Assistant"}:{" "}
                </span>
                {quote.displayText}
              </button>
              <button
                type="button"
                onClick={() => setQuote(null)}
                aria-label="Remove quote"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-faint hover:text-text"
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          ) : null}
          {/* Composer — exactly like the owner's mock (2026-12-04): ONE
              row at every width: link (chain) icon for files/pictures +
              input + mic + blue send. The row lives in ChatComposer
              (perf, 2026-12-04): the draft text lives there, so a
              keystroke re-renders only the composer, never this thread.
              The thread gets the text once, via onSend. */}
          <ChatComposer
            ref={composerRef}
            placeholder={
              standardsMode
                ? "Ask about a standard — e.g. what does BS 8110 say about cover?"
                : pendingPhoto
                  ? "Add notes about the photo — assumptions or values it doesn't show…"
                  : pendingQuestion
                    ? "Your answer…"
                    : lastResult
                      ? "Ask about this result…"
                      : "Describe the problem…"
            }
            pendingPhoto={pendingPhoto}
            onRemovePendingPhoto={() => setPendingPhoto(null)}
            sendDisabled={busy !== null}
            recording={recording !== null}
            attachOpen={attachOpen}
            onSend={handleComposerSend}
            onToggleAttach={handleComposerToggleAttach}
            onStartRecording={handleComposerStartRecording}
            onStopRecording={handleComposerStopRecording}
          />
        </div>
      </div>
    </div>
  );
}

/* ---- About modal — the development disclaimer as a modal ---- */

/**
 * AboutAssistantModal — the disclaimer, behind the info icon in the
 * sticky chat top bar (user, 2026-12-04). The words used to sit under
 * the composer (desktop) and in the "+" sheet (phones); both copies
 * are gone — this modal is the one place the text appears.
 *
 * Follows the RecentChatsModal / LearnRewardsModal pattern: portaled
 * to <body>, Escape or a backdrop tap closes it, background scroll is
 * locked while open, the close button takes focus, and focus returns
 * to the trigger on close (the parent owns the trigger ref). On a
 * phone it is a bottom sheet (max 88dvh, bottom-flush, safe-area
 * padding so the last line stays reachable); on desktop a centered
 * card. The TabBar is hidden while open (body `data-chat-about-open`
 * + globals.css), same as the other modals.
 */
function AboutAssistantModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (isOutsideTap(sheetRef.current, e.target)) onClose();
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown, true);
    document.body.dataset.chatAboutOpen = "true";
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => closeRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown, true);
      delete document.body.dataset.chatAboutOpen;
      document.body.style.overflow = prevOverflow;
      clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 px-3 pb-0 pt-3 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-assistant-dialog-title"
      id="about-assistant-dialog"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        className="card flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl sm:max-w-md sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2
            id="about-assistant-dialog-title"
            className="flex items-center gap-2 text-base font-semibold"
          >
            <Icon name="info" size={18} className="text-accent" /> About this assistant
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close about this assistant"
            className="btn btn-ghost grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-5 sm:pb-5">
          <p className="text-sm leading-relaxed text-muted">
            The assistant is still in development — it can misunderstand a question or get a number wrong. Check important results before using them.
          </p>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-border bg-surface-2/40 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-primary h-11 px-4 text-sm font-medium"
          >
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ---- one turn in the thread ---- */

function AssumptionAdder({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <div className="mt-2 flex gap-2">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add an assumption of your own, e.g. 'pin + roller supports'"
        className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
      />
      <button
        type="button"
        className="btn btn-ghost h-10 shrink-0"
        disabled={!text.trim()}
        onClick={() => {
          onAdd(text.trim());
          setText("");
        }}
      >
        Add
      </button>
    </div>
  );
}

export function ThreadTurn({
  turn,
  turns,
  busy,
  saveProject,
  setSaveProject,
  newProjectName,
  setNewProjectName,
  saveState,
  projects,
  unitPreferences = null,
  onSolve,
  onSave,
  onSaveVariation,
  savingVariation,
  onNarrateResult,
  narratingResultId,
  onResultChip,
  onPickReport,
  onSetValue,
  onSetTextValue,
  onChangeMethod,
  onAddAssumption,
  onChooseChoice,
  onSwitchMethod,
  onRetry,
  onFocusInput,
  onJumpToTurn,
}: {
  turn: Turn;
  turns: Turn[];
  busy: boolean;
  saveProject: string;
  setSaveProject: (slug: string) => void;
  newProjectName: string;
  setNewProjectName: (name: string) => void;
  saveState: SaveState;
  projects: { slug: string; name: string }[];
  /** The viewer's unit preferences — solved results are re-expressed in
   *  them (display only). */
  unitPreferences?: UnitPreferences | null;
  onSolve: (turnId: string) => void;
  onSave: (turnId: string) => void;
  onSaveVariation: (turn: Extract<Turn, { kind: "assistant-followup" }>) => void;
  savingVariation: string | null;
  onNarrateResult: (turnId: string) => void;
  /** The result turn currently being explained, if any — its chip shows
   *  the honest "Explaining…" label instead of a dead button. */
  narratingResultId: string | null;
  /** A quick chip under a result ("Change an input" / "Different check")
   *  — sends the matching follow-up anchored to that result. */
  onResultChip: (turnId: string, chip: "change" | "different") => void;
  onPickReport: (projectSlug: string, reportSlug: string, title: string) => void;
  onSetValue: (turnId: string, name: string, raw: string) => void;
  onSetTextValue: (turnId: string, name: string, value: string) => void;
  onChangeMethod: (turnId: string, key: string) => void;
  onAddAssumption: (turnId: string, text: string) => void;
  onChooseChoice: (turnId: string, methodKey: string) => void;
  onSwitchMethod: (turnId: string, target: string, carry: Record<string, number | string>) => void;
  onRetry: (retry: Retry) => void;
  onFocusInput: () => void;
  /** Quote click (user, 2026-12-04): tapping the quote threaded
   *  above a bubble jumps to the quoted turn. */
  onJumpToTurn: (turnId: string) => void;
}) {
  if (turn.kind === "user-text") {
    const quote = turn.quote;
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%]">
          {/* The quote this message was sent with, threaded above the
              bubble like a reply — the record on the turn, so it
              survives reload. Tapping it jumps to the quoted turn
              (user, 2026-12-04): a real button, same display as
              before (left border + author + 2-line quote) with a
              hover state as the only new affordance. */}
          {quote ? (
            <button
              type="button"
              onClick={() => onJumpToTurn(quote.turnId)}
              aria-label="Jump to quoted message"
              title="Tap to jump to the quoted message"
              className="mb-1 block w-full cursor-pointer rounded-lg border-l-2 border-primary/60 bg-surface-2 px-3 py-1.5 text-left transition-colors hover:border-primary"
            >
              <span className="block text-[11px] font-medium text-primary">
                {quote.author === "you" ? "You" : "Assistant"}
              </span>
              <span className="block line-clamp-2 text-xs text-muted">
                {quote.displayText}
              </span>
            </button>
          ) : null}
          <div className="rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm text-primary-fg">
            {turn.text}
          </div>
        </div>
      </div>
    );
  }

  if (turn.kind === "user-image") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%]">
          {turn.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={turn.image}
              alt={turn.name || "Question photo"}
              className="max-h-64 w-auto max-w-full rounded-2xl rounded-br-sm border border-border"
            />
          ) : (
            <div className="rounded-2xl rounded-br-sm border border-border bg-surface-2 px-4 py-2.5 text-sm text-muted">
              Photo attached earlier ({turn.name || "not kept after reload"})
            </div>
          )}
          {/* The words typed alongside the photo (image+text composer)
              — the same blue bubble as a text message, under the photo,
              so the thread reads as one message carrying both. */}
          {turn.text ? (
            <div className="mt-1 rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm text-primary-fg">
              {turn.text}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (turn.kind === "assistant-text") {
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm leading-relaxed">{turn.text}</p>
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-question") {
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm">
            This looks like a <span className="font-medium">{turn.methodName}</span>.
          </p>
          {turn.known.length > 0 ? (
            <ul className="mt-2 space-y-0.5 text-sm">
              {turn.known.map((k) => (
                <li key={k.label}>
                  {k.label}: <span className="font-medium">{k.value}</span>{" "}
                  <span className="text-faint">{k.unit}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-2 text-sm font-medium">{turn.question}</p>
          {turn.note ? <p className="mt-1 text-xs text-muted">{turn.note}</p> : null}
          <p className="mt-1 text-xs text-faint">Answer below — a number with its unit is enough.</p>
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-choice") {
    const recommended = turn.choice.options.find((o) => o.recommended);
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm font-medium">{turn.choice.question}</p>
          {recommended ? (
            <p className="mt-1 text-xs text-muted">
              Listed best match first — the top option is the recommendation.
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">Pick the type that fits your problem.</p>
          )}
          <div className="mt-3 space-y-2">
            {turn.choice.options.map((o, i) => (
              <button
                key={o.methodKey}
                type="button"
                onClick={() => onChooseChoice(turn.id, o.methodKey)}
                disabled={busy}
                className="block w-full rounded-lg border border-border bg-surface px-3 py-2 text-left text-sm hover:border-primary disabled:opacity-40"
              >
                <span className="font-medium">
                  <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-2 text-xs text-muted">
                    {i + 1}
                  </span>
                  {o.name}
                  {o.recommended ? (
                    <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">
                      Recommended
                    </span>
                  ) : null}
                </span>
                <span className="block text-xs text-muted">
                  <ClauseText text={o.fits} />
                </span>
                <span className="block text-xs text-faint">
                  {o.reason} · {codeLabel(o.code)}
                </span>
              </button>
            ))}
          </div>
          {recommended ? (
            <button
              type="button"
              onClick={() => onChooseChoice(turn.id, recommended.methodKey)}
              disabled={busy}
              className="btn btn-primary mt-3 h-10 px-4 text-sm disabled:opacity-40"
            >
              Go with the recommendation — {recommended.name}
            </button>
          ) : null}
          {turn.choice.factors.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-muted">Worth knowing before you pick</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                {turn.choice.factors.map((f) => (
                  <li key={f.name}>
                    {f.label}
                    {f.value != null ? `: ${f.value}${f.unit ? ` ${f.unit}` : ""}` : ""}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-faint">
                Type any of these below and the choice updates — or just pick a type.
              </p>
            </div>
          ) : null}
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-confirm") {
    const spec: PhotoMethodSpec | null = photoMethod(turn.specKey);
    if (!spec) return null;
    const missing = missingRequired(spec, turn.values);
    const neededText = missingText(spec, turn.values);
    const extra = spec.extraCheck?.(turn.values) ?? null;
    const canSolve = missing.length === 0 && extra === null;
    // Dual-mode methods name the direction the inputs decide (design vs
    // analysis) so the user sees what will be solved for before pressing
    // Solve — a design photo never silently becomes an analysis.
    const modeNote = spec.modeNote?.(turn.values) ?? null;
    const assumptions = [...(turn.extraction?.assumptions ?? []), ...turn.extraAssumptions];
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm border border-border bg-surface p-4">
          <p className="text-sm font-semibold">Check the inputs — then solve</p>
          <p className="mt-1 text-xs text-muted">
            {turn.source === "photo"
              ? "Every number below was read from the image — please check it. Nothing is solved from an unconfirmed extraction."
              : "Everything below came from your description and your answers — please check it. Nothing is guessed."}
          </p>
          {turn.extractedBy ? (
            <p className="mt-2 text-xs text-faint">
              Read by {turn.extractedBy.provider}
              {turn.extractedBy.model ? ` (${turn.extractedBy.model})` : ""} — extraction only, it
              did no calculating.
            </p>
          ) : null}
          {turn.reason ? <p className="mt-2 text-sm text-muted">{turn.reason}</p> : null}
          {turn.assumedNote ? (
            <p className="mt-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs text-muted">
              {turn.assumedNote}
            </p>
          ) : null}
          <label className="mt-3 block">
            <span className="text-xs font-medium text-muted">Calculation</span>
            <select
              value={spec.key}
              onChange={(e) => onChangeMethod(turn.id, e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            >
              {PHOTO_METHODS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name} — {m.blurb}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {spec.params.map((p) => {
              // One side of a needsOneOf pair already given: the other
              // side is settled, not a field asking to be filled — it
              // shows as the outcome (or as not needed), read-only.
              // The given side stays editable, so clearing it re-opens
              // the other side.
              const settled = settledNoteFor(spec, turn.values, p);
              if (settled) {
                return (
                  <div key={p.name} className="block">
                    <span className="text-xs font-medium text-muted">
                      {turn.code ? paramLabelForCode(p.name, p.label, turn.code) : p.label}{" "}
                      <span className="text-faint">({p.unit || "no unit"})</span>
                    </span>
                    <div className="mt-1 flex min-h-10 items-center rounded-md border border-border bg-surface-2 px-3 text-sm text-muted">
                      {settled}
                    </div>
                  </div>
                );
              }
              return (
              <label key={p.name} className="block">
                <span className="text-xs font-medium text-muted">
                  {/* The picker's code names the strengths its own way
                      (f_cu under BS 8110, f_ck under EC2, f′_c under ACI);
                      the photo path keeps its static labels, which were
                      authored per method. */}
                  {turn.code ? paramLabelForCode(p.name, p.label, turn.code) : p.label}{" "}
                  <span className="text-faint">({p.unit || "no unit"})</span>
                  {p.required ? <span className="text-danger"> *</span> : null}
                </span>
                {p.kind === "text" ? (
                  <select
                    value={String(turn.values[p.name] ?? "")}
                    onChange={(e) => onSetTextValue(turn.id, p.name, e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  >
                    {(p.options ?? []).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    value={turn.values[p.name] ?? ""}
                    onChange={(e) => onSetValue(turn.id, p.name, e.target.value)}
                    className="mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
                )}
                {p.hint ? <span className="mt-0.5 block text-xs text-faint">{p.hint}</span> : null}
              </label>
              );
            })}
          </div>
          {turn.extraction && turn.extraction.unclear.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-muted">Hard to read in the photo</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                {turn.extraction.unclear.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {turn.extraction && turn.extraction.missing.length > 0 ? (
            <div className="mt-3 rounded-lg border border-warning bg-warning-soft/50 p-3">
              <p className="text-sm font-medium">Missing from the question</p>
              <p className="mt-1 text-sm text-muted">
                The photo does not give: {turn.extraction.missing.join(", ")}. Fill the value in
                above, or take a photo that shows it — it was not guessed.
              </p>
            </div>
          ) : null}
          <div className="mt-3">
            <p className="text-xs font-medium text-muted">Assumptions stated in the question</p>
            {assumptions.length > 0 ? (
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                {assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-muted">None stated in the question.</p>
            )}
            <AssumptionAdder onAdd={(text) => onAddAssumption(turn.id, text)} />
          </div>
          {neededText ? (
            <p className="mt-3 text-sm text-danger">Still needed before solving: {neededText}.</p>
          ) : null}
          {extra ? <p className="mt-3 text-sm text-danger">{extra}</p> : null}
          {modeNote ? <p className="mt-3 text-sm text-muted">{modeNote}</p> : null}
          <button
            type="button"
            onClick={() => onSolve(turn.id)}
            disabled={!canSolve || busy}
            className="btn btn-primary mt-3 h-11 w-full disabled:opacity-40 sm:w-auto"
          >
            <Icon name="activity" size={16} /> Solve these inputs
          </button>
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-result") {
    const narrated = turns.some(
      (t) => t.kind === "assistant-result-narration" && t.baseTurnId === turn.id,
    );
    return (
      <div className="space-y-4">
        <ChatResultCard example={turn.example} unitPreferences={unitPreferences} />
        {/* Quick chips — the mock's row under the result (2026-12-04).
            "Why?" explains the result from its own engine numbers (the
            chip shows "Explaining…" while it runs, and is gone once an
            explanation exists — same rule the old button had); the other
            two send a follow-up anchored to this result, so the question
            is asked about THIS result, not the latest one. No chip sends
            anything without the user tapping it. */}
        <div className="flex flex-wrap gap-2">
          {narrated ? null : (
            <button
              type="button"
              onClick={() => onNarrateResult(turn.id)}
              disabled={busy || narratingResultId === turn.id}
              className="btn btn-soft h-8 rounded-full px-4 text-sm disabled:opacity-40"
            >
              <Icon name="sparkle" size={16} />
              {narratingResultId === turn.id ? "Explaining…" : "Why?"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onResultChip(turn.id, "change")}
            disabled={busy}
            className="btn btn-soft h-8 rounded-full px-4 text-sm disabled:opacity-40"
          >
            Change an input
          </button>
          <button
            type="button"
            onClick={() => onResultChip(turn.id, "different")}
            disabled={busy}
            className="btn btn-soft h-8 rounded-full px-4 text-sm disabled:opacity-40"
          >
            Different check
          </button>
        </div>
        {turn.assumptions.length > 0 ? (
          <div className="card p-4">
            <p className="text-sm font-medium">Assumptions in this answer</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
              {turn.assumptions.map((a, i) => (
                <li key={i}>
                  <ClauseText text={a} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {turn.suitability ? (
          <div className="card p-4">
            <p className="text-sm font-medium">A better fit?</p>
            <p className="mt-1 text-sm text-muted">{turn.suitability.message}</p>
            <button
              type="button"
              onClick={() => onSwitchMethod(turn.id, turn.suitability!.target, turn.suitability!.carry)}
              disabled={busy}
              className="btn btn-soft mt-3 h-10 px-4 text-sm disabled:opacity-40"
            >
              Try {photoMethod(turn.suitability.target)?.name ?? turn.suitability.target} instead — values carried over
            </button>
          </div>
        ) : null}
        <div className="card p-4">
          <p className="text-sm font-medium">Save this analysis?</p>
          <p className="mt-1 text-sm text-muted">
            Only the confirmed parameters are saved, as a normal analysis.
          </p>
          {turn.saved ? (
            <p className="mt-3 text-sm">
              Saved to {turn.saved.projectName ?? projects.find((p) => p.slug === turn.saved?.projectSlug)?.name ?? "the project"}.{" "}
              <Link
                href={`/projects/${turn.saved.projectSlug}/analyses/${turn.saved.analysisSlug}`}
                className="font-medium text-primary underline"
              >
                Open the saved analysis
              </Link>{" "}
              ·{" "}
              <Link
                href={`/projects/${turn.saved.projectSlug}/analyses/${turn.saved.analysisSlug}#report-calculation`}
                className="font-medium text-primary underline"
              >
                Report a wrong number
              </Link>
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              {projects.length > 0 ? (
                <select
                  value={saveProject}
                  onChange={(e) => setSaveProject(e.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                >
                  {projects.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="New project name"
                  className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                />
              )}
              <button
                type="button"
                onClick={() => onSave(turn.id)}
                disabled={saveState.kind === "saving" || (projects.length === 0 && !newProjectName.trim())}
                className="btn btn-primary h-10 disabled:opacity-40"
              >
                {saveState.kind === "saving" ? "Saving…" : "Save analysis"}
              </button>
            </div>
          )}
          {turn.saveError ? <p className="mt-2 text-sm text-danger">{turn.saveError}</p> : null}
        </div>
      </div>
    );
  }

  if (turn.kind === "assistant-followup") {
    const base = turns.find((t) => t.id === turn.baseTurnId && t.kind === "assistant-result");
    const baseSaved = base && base.kind === "assistant-result" ? base.saved : null;
    const baseline = base && base.kind === "assistant-result" ? base.example : null;
    // The baseline-vs-variant diff, computed once: a row whose result
    // exists in only one run has a null side and renders "—" there, so
    // the note below says so in words instead of leaving bare dashes
    // (live failure 2026-12-04: four what-ifs showed all "—" with no
    // explanation — the orchestrator now declines a variant with no
    // comparable numbers at all, and this covers a partial match).
    const diffs =
      turn.answer.kind === "whatif" && turn.answer.variant && turn.answer.change && baseline
        ? diffResults(baseline.results, turn.answer.variant.results)
        : null;
    const hasMissingSide = diffs?.some((r) => r.baseline === null || r.variant === null) ?? false;
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          {turn.answer.kind === "simplify" ? (
            <p className="text-xs font-medium uppercase tracking-wider text-faint">Short summary</p>
          ) : null}
          {turn.answer.kind === "declined" ? (
            <p className="mt-2 text-sm text-muted">
              The orchestrator couldn&apos;t answer that:{" "}
              <ClauseText text={turn.answer.answer} />
            </p>
          ) : (
            turn.answer.answer.split(/\n\n+/).map((para, j) => (
              <p key={j} className="mt-2 text-sm leading-relaxed">
                <ClauseText text={para} />
              </p>
            ))
          )}
          {turn.answer.kind === "whatif" && turn.answer.variant && turn.answer.change && baseline ? (
            <div className="mt-3 space-y-2">
              <p className="text-sm">
                <span className="font-medium">{turn.answer.change.label}:</span>{" "}
                {turn.answer.change.oldValue} →{" "}
                <span className="font-medium">{turn.answer.change.newValue}</span>
              </p>
              {/* Phones: one stacked card per result — the 4-column table
                  needs sideways scrolling at phone width (same shape as
                  WhatIfCompare, which already stacks). The table is sm+. */}
              <div className="space-y-2 sm:hidden">
                {(diffs ?? []).map((r) => (
                  <div key={r.key} className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-sm font-medium">
                      {r.label}{" "}
                      <span className="text-xs font-normal text-faint">{r.unit ? `(${r.unit})` : ""}</span>
                    </p>
                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                      <div>
                        <dt className="text-xs text-faint">This result</dt>
                        <dd className="tabular-nums">{fmtNum(r.baseline)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-faint">With the change</dt>
                        <dd className="font-medium tabular-nums">{fmtNum(r.variant)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-faint">Change</dt>
                        <dd className="tabular-nums">
                          {r.delta === null
                            ? "—"
                            : `${r.delta > 0 ? "+" : ""}${fmtNum(r.delta)}${r.deltaPct === null ? "" : ` (${r.deltaPct > 0 ? "+" : ""}${fmtNum(r.deltaPct)}%)`}`}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
              <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface sm:block">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted">
                      <th className="px-3 py-2 font-medium">Result</th>
                      <th className="px-3 py-2 text-right font-medium">This result</th>
                      <th className="px-3 py-2 text-right font-medium">With the change</th>
                      <th className="px-3 py-2 text-right font-medium">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(diffs ?? []).map((r) => (
                      <tr key={r.key} className="border-b border-border/60 last:border-0">
                        <td className="px-3 py-2">
                          {r.label}{" "}
                          <span className="text-xs text-faint">{r.unit ? `(${r.unit})` : ""}</span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{fmtNum(r.baseline)}</td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums">
                          {fmtNum(r.variant)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {r.delta === null
                            ? "—"
                            : `${r.delta > 0 ? "+" : ""}${fmtNum(r.delta)}${r.deltaPct === null ? "" : ` (${r.deltaPct > 0 ? "+" : ""}${fmtNum(r.deltaPct)}%)`}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {hasMissingSide ? (
                <p className="text-xs text-muted">
                  A result only one run produced shows — in the other column.
                </p>
              ) : null}
              <p className="text-xs text-faint">
                This variation isn&apos;t saved yet — the numbers above come from a fresh engine
                run.
              </p>
              {baseSaved ? (
                <button
                  type="button"
                  onClick={() => onSaveVariation(turn)}
                  disabled={savingVariation !== null}
                  className="btn btn-soft h-9 px-4 text-sm"
                >
                  {savingVariation === turn.id ? "Saving…" : "Save this variation"}
                </button>
              ) : (
                <p className="text-xs text-muted">
                  Save the result above to keep this variation.
                </p>
              )}
            </div>
          ) : null}
          {turn.answer.guarded ? (
            <div className="mt-3 rounded-lg border border-border bg-surface px-3 py-2">
              <p className="text-sm">
                I couldn&apos;t check every number in the full answer against the engine, so
                here&apos;s the engine&apos;s own summary instead.
              </p>
              <button
                type="button"
                onClick={() =>
                  onRetry({
                    type: "followup",
                    question: turn.question,
                    baseTurnId: turn.baseTurnId,
                    quotedContext: turn.quotedContext ?? null,
                  })
                }
                disabled={busy}
                className="btn btn-soft mt-2 h-9 px-4 text-sm"
              >
                Try the full answer again
              </button>
            </div>
          ) : null}
          {turn.answer.citations.length > 0 ? (
            <p className="mt-2 text-xs text-faint">
              Sources:{" "}
              {turn.answer.citations.map((c, i) => (
                <span key={i}>
                  {i > 0 ? " · " : null}
                  {c.href ? (
                    <Link
                      href={c.href as Route}
                      className="font-medium text-primary underline"
                    >
                      {c.text}
                    </Link>
                  ) : (
                    c.text
                  )}
                </span>
              ))}
            </p>
          ) : null}
          {baseSaved ? (
            <p className="mt-2 text-sm">
              <Link
                href={`/projects/${baseSaved.projectSlug}/analyses/${baseSaved.analysisSlug}`}
                className="font-medium text-primary underline"
              >
                Full worked calculation
              </Link>
            </p>
          ) : null}
          <p className="mt-2 text-xs text-faint">
            {turn.answer.provider === "template"
              ? "Written from the engine's own results — no language model was used."
              : `Answered by ${turn.answer.provider}${turn.answer.model ? ` · ${turn.answer.model}` : ""}.`}
          </p>
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-report-picker") {
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm font-medium">Which report should I explain?</p>
          <p className="mt-1 text-xs text-muted">
            One plain-language summary of the whole report — what was checked, what the numbers
            mean, and anything that did not pass.
          </p>
          <div className="mt-3 space-y-2">
            {turn.reports.map((r) => (
              <button
                key={`${r.projectSlug}/${r.reportSlug}`}
                type="button"
                onClick={() => onPickReport(r.projectSlug, r.reportSlug, r.title)}
                disabled={busy}
                className="block w-full rounded-lg border border-border bg-surface px-3 py-2 text-left text-sm hover:border-primary disabled:opacity-40"
              >
                <span className="font-medium">{r.title}</span>
                <span className="block text-xs text-muted">
                  {r.projectName} · {r.sections} {r.sections === 1 ? "section" : "sections"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-narration") {
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm font-medium">Explained for a client — {turn.title}</p>
          {turn.narration.narrative.split(/\n\n+/).map((para, j) => (
            <p key={j} className="mt-2 text-sm leading-relaxed">
              <ClauseText text={para} />
            </p>
          ))}
          {turn.narration.skipped.length > 0 ? (
            <div className="mt-3 rounded-lg border border-warning bg-warning-soft/50 p-3">
              <p className="text-sm font-medium">Not covered in this explanation</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                {turn.narration.skipped.map((s, i) => (
                  <li key={i}>
                    {s.label} — {s.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {turn.narration.guarded ? (
            <p className="mt-2 text-xs text-muted">
              The draft was checked against the report&apos;s numbers and replaced with a plain
              summary, because it contained a number the engine did not produce.
            </p>
          ) : null}
          {turn.narration.citations.length > 0 ? (
            <p className="mt-2 text-xs text-faint">
              Sources:{" "}
              {normalizeNarrationCitations(turn.narration.citations).map((c, i) => (
                <span key={i}>
                  {i > 0 ? " · " : null}
                  {c.href ? (
                    <Link
                      href={c.href as Route}
                      className="font-medium text-primary underline"
                    >
                      {c.text}
                    </Link>
                  ) : (
                    c.text
                  )}
                </span>
              ))}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-faint">
            {turn.narration.provider === "template"
              ? "Written from the report's own results — no language model was used."
              : `Explained by ${turn.narration.provider}${turn.narration.model ? ` · ${turn.narration.model}` : ""}.`}
          </p>
          <p className="mt-2 text-sm">
            <Link
              href={`/projects/${turn.projectSlug}/reports/${turn.reportSlug}`}
              className="font-medium text-primary underline"
            >
              Open the report
            </Link>
          </p>
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-result-narration") {
    const base = turns.find((t) => t.id === turn.baseTurnId && t.kind === "assistant-result");
    const baseSaved = base && base.kind === "assistant-result" ? base.saved : null;
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm font-medium">Explained in plain language — {turn.title}</p>
          {turn.narration.narrative.split(/\n\n+/).map((para, j) => (
            <p key={j} className="mt-2 text-sm leading-relaxed">
              <ClauseText text={para} />
            </p>
          ))}
          {turn.narration.guarded ? (
            <p className="mt-2 text-xs text-muted">
              The draft was checked against the result&apos;s numbers and replaced with a plain
              summary, because it contained a number the engine did not produce.
            </p>
          ) : null}
          {turn.narration.citations.length > 0 ? (
            <p className="mt-2 text-xs text-faint">
              Sources:{" "}
              {normalizeNarrationCitations(turn.narration.citations).map((c, i) => (
                <span key={i}>
                  {i > 0 ? " · " : null}
                  {c.href ? (
                    <Link
                      href={c.href as Route}
                      className="font-medium text-primary underline"
                    >
                      {c.text}
                    </Link>
                  ) : (
                    c.text
                  )}
                </span>
              ))}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-faint">
            {turn.narration.provider === "template"
              ? "Written from the result's own numbers — no language model was used."
              : `Explained by ${turn.narration.provider}${turn.narration.model ? ` · ${turn.narration.model}` : ""}.`}
          </p>
          {baseSaved ? (
            <p className="mt-2 text-sm">
              <Link
                href={`/projects/${baseSaved.projectSlug}/analyses/${baseSaved.analysisSlug}`}
                className="font-medium text-primary underline"
              >
                Open the saved analysis
              </Link>
            </p>
          ) : null}
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-standards") {
    const answered = turn.answer.kind === "answered";
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm font-medium">
            {answered ? "From the standards library" : "The library doesn't cover that"}
          </p>
          {turn.answer.answer.split(/\n\n+/).map((para, j) => (
            <p key={j} className="mt-2 text-sm leading-relaxed">
              <ClauseText text={para} />
            </p>
          ))}
          {turn.answer.guarded ? (
            <p className="mt-2 text-xs text-muted">
              The draft was checked against the library passages and replaced with a plain
              summary, because it contained a number or a source the passages do not state.
            </p>
          ) : null}
          {turn.answer.citations.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium text-muted">Sources</p>
              <ul className="mt-1 space-y-1">
                {turn.answer.citations.map((c, i) => (
                  <li key={i} className="text-sm">
                    {c.href ? (
                      <Link href={c.href as Route} className="font-medium text-primary underline">
                        {c.code || c.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{c.code || c.title}</span>
                    )}
                    {c.title && c.code ? <span className="text-muted"> — {c.title}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {turn.answer.kind === "declined" ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={onFocusInput} className="btn btn-ghost h-10">
                Ask it differently
              </button>
              <Link href="/knowledge" className="btn btn-soft h-10">
                Browse the library
              </Link>
            </div>
          ) : null}
          <p className="mt-2 text-xs text-faint">
            {turn.answer.provider === "template"
              ? "Written from the library passages — no language model was used."
              : `Answered by ${turn.answer.provider}${turn.answer.model ? ` · ${turn.answer.model}` : ""}.`}
            {turn.answer.retrieval === "keyword"
              ? " Found by keyword search — the search index has no embeddings yet."
              : ""}
          </p>
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-route-only") {
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm">
            This looks like a <span className="font-medium">{turn.methodName}</span>.
          </p>
          {turn.reason ? <p className="mt-1 text-sm text-muted">{turn.reason}</p> : null}
          {turn.href ? (
            <div className="mt-3">
              <Link href={turn.href as Route} className="btn btn-primary h-10">
                Open in the wizard <Icon name="arrow-right" size={16} />
              </Link>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">
              The chat has no form for this one yet — open it from Methods.
            </p>
          )}
        </div>
      </AssistantBubble>
    );
  }

  if (turn.kind === "assistant-declined") {
    return (
      <AssistantBubble>
        <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
          <p className="text-sm leading-relaxed">{turn.text}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/analyses/new" className="btn btn-primary h-10">
              Open the wizard <Icon name="arrow-right" size={16} />
            </Link>
            <button type="button" onClick={onFocusInput} className="btn btn-ghost h-10">
              Describe it differently
            </button>
          </div>
        </div>
      </AssistantBubble>
    );
  }

  // assistant-error
  return (
    <AssistantBubble>
      <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-4 py-3">
        <p className="text-sm text-muted">{turn.message}</p>
        {turn.reason === "unreachable" && turn.retry ? (
          <div className="mt-3">
            <OrchestratorWakePanel message={turn.message} onRetry={() => onRetry(turn.retry!)} />
          </div>
        ) : turn.retry ? (
          <button
            type="button"
            onClick={() => onRetry(turn.retry!)}
            disabled={busy}
            className="btn btn-soft mt-2 h-8 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? (
              <>
                <Icon name="activity" size={13} className="animate-spin" /> Retrying…
              </>
            ) : (
              "Try again"
            )}
          </button>
        ) : null}
      </div>
    </AssistantBubble>
  );
}
