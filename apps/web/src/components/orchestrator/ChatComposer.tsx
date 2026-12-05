import { forwardRef, memo, useCallback, useImperativeHandle, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  createNavPressState,
  navClickAfterPress,
  navPressCancel,
  navPressCapture,
  navPressDown,
  navPressUp,
} from "@/components/analyses/nav-press";

/**
 * ChatComposer — the chat's composer row, split out of ChatThread
 * (performance fix, user 2026-12-04 ~12:51 WAT).
 *
 * The lag: the textarea was a controlled input whose state lived in
 * ChatThread (3,382 lines, zero memoization), so every keystroke —
 * typing AND backspace — re-rendered the entire thread (all turns,
 * KaTeX, diagrams, impact lines) plus a scrollHeight layout read.
 * The draft now lives HERE: a keystroke calls only this component's
 * setDraft, so only the composer re-renders; the thread never hears
 * about a keystroke. The thread gets the text once, via onSend, when
 * the user sends — and onSend returns whether the send was accepted,
 * so the draft clears only on a real send (a send refused while busy
 * keeps the text, exactly like the old composer).
 *
 * The component is memoized (React.memo) and the thread passes stable
 * props (useCallback wrappers), so a thread re-render for any other
 * reason — a turn arriving, the recording timer ticking every second —
 * skips the composer too, and the draft survives it.
 *
 * Kept exactly: the mock's one row (link + input + mic + blue send),
 * auto-resize to 120px, typing possible while an answer is being
 * worked on (the field is disabled only while recording), and the
 * one-tap Send nav-press handling (pointerdown freezes the layout so
 * a tap right after typing cannot be swallowed by the keyboard
 * dismissing — live 2026-12-03).
 */
export type ChatComposerHandle = {
  /** Focus the input (new chat, thread switch, quote). */
  focus: () => void;
  /** Replace the draft — the voice transcription drops its text here
   *  for review before sending. Resizes and focuses. */
  setValue: (text: string) => void;
};

type ChatComposerProps = {
  placeholder: string;
  /** An answer is being worked on — Send stays disabled, typing stays on. */
  sendDisabled: boolean;
  /** A recording is running — the field is disabled and the mic is a stop button. */
  recording: boolean;
  /** The photo picker is open — the link button is an X that closes it. */
  attachOpen: boolean;
  /** A photo staged for the next send (image+text composer, user
   *  2026-12-04): shown as a thumbnail above the input with an X to
   *  remove it. Send is allowed with an empty draft while one is
   *  staged — the photo alone is a send. */
  pendingPhoto: { image: string; name: string } | null;
  /** Remove the staged photo (the X on the thumbnail). */
  onRemovePendingPhoto: () => void;
  /** Send the draft. Returns true when the send was accepted (the draft
   *  clears); false keeps the text (busy, or the double-send guard). */
  onSend: (text: string) => boolean;
  onToggleAttach: () => void;
  onStartRecording: () => void;
  onStopRecording: (save: boolean) => void;
};

function resizeTextarea(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${Math.min(120, el.scrollHeight)}px`;
}

export const ChatComposer = memo(
  forwardRef<ChatComposerHandle, ChatComposerProps>(function ChatComposer(
    {
      placeholder,
      sendDisabled,
      recording,
      attachOpen,
      pendingPhoto,
      onRemovePendingPhoto,
      onSend,
      onToggleAttach,
      onStartRecording,
      onStopRecording,
    },
    ref,
  ) {
    const [draft, setDraft] = useState("");
    /** Mirror of the draft for the send path: the nav-press pointerup
     *  handler fires outside the render, so it must read the draft as
     *  it is now, not as it was at the last render. */
    const draftRef = useRef("");
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const sendPressRef = useRef(createNavPressState());
    /** Accepted-send count — the nav-press scope (nav-press.ts): the
     *  500ms press guard only swallows a second tap in the SAME scope,
     *  so a tap after a send has already landed is never mistaken for
     *  a habitual double-tap. Increments only on an accepted send. */
    const sendCountRef = useRef(0);

    useImperativeHandle(
      ref,
      () => ({
        focus: () => inputRef.current?.focus(),
        setValue: (text: string) => {
          draftRef.current = text;
          setDraft(text);
          const el = inputRef.current;
          if (el) resizeTextarea(el);
          el?.focus();
        },
      }),
      [],
    );

    const send = useCallback(() => {
      const text = draftRef.current.trim();
      // A staged photo is a send on its own — an empty draft still
      // sends the photo (photo-only, exactly as before).
      if (!text && !pendingPhoto) return;
      if (!onSend(text)) return;
      sendCountRef.current += 1;
      draftRef.current = "";
      setDraft("");
      const el = inputRef.current;
      if (el) el.style.height = "";
    }, [onSend, pendingPhoto]);

    // One-tap Send after typing (nav-press.ts): pointerdown freezes the
    // layout (no blur, no keyboard dismiss, no compatibility click), the
    // send fires on pointerup only if the pointer barely moved — a tap,
    // not a scroll starting on the button. Mouse keeps the normal click
    // path; keyboard Enter/Space fires click only. A click within 1s of a
    // press-send is ignored, so the same tap can never double-send (the
    // synchronous sendingRef guard in the thread still stands behind it).
    // The press guard is scoped to the accepted-send count: a tap after
    // a send has landed is a new message, never a habitual double-tap.
    const sendPressDownHandler = useCallback(
      (e: {
        pointerType: string;
        clientX: number;
        clientY: number;
        preventDefault: () => void;
        currentTarget?: { setPointerCapture?: (pointerId: number) => void } | null;
        pointerId?: number;
      }) => {
        if (navPressDown(sendPressRef.current, e, undefined, sendCountRef.current)) {
          e.preventDefault();
          // Pointer capture (live 2026-12-04 15:04, both fresh threads):
          // if the freeze does not hold and the layout shifts, the
          // button moves out from under the finger before pointerup —
          // capture retargets pointerup to the button so the tap sends.
          navPressCapture(e);
        }
      },
      [],
    );
    const sendPressUpHandler = useCallback(
      (e: { clientX: number; clientY: number }) => {
        if (navPressUp(sendPressRef.current, e)) send();
      },
      [send],
    );
    const sendPressCancelHandler = useCallback(() => {
      navPressCancel(sendPressRef.current);
    }, []);
    const sendClickHandler = useCallback(() => {
      if (navClickAfterPress(sendPressRef.current)) return;
      send();
    }, [send]);

    return (
      <div>
        {/* Staged photo (image+text composer, user 2026-12-04): the
            picked photo waits here, above the input, until Send — a
            small thumbnail with the file name and an X to remove it.
            Nothing is sent on pick. */}
        {pendingPhoto ? (
          <div className="mb-1.5 flex items-center gap-2 rounded-lg border border-border bg-surface-2 py-1 pl-1 pr-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pendingPhoto.image}
              alt={pendingPhoto.name || "Photo to send"}
              className="h-12 w-12 shrink-0 rounded-md object-cover"
            />
            <span className="min-w-0 flex-1 truncate text-xs text-muted">
              {pendingPhoto.name || "Photo"}
            </span>
            <button
              type="button"
              onClick={onRemovePendingPhoto}
              aria-label="Remove photo"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-faint hover:text-text"
            >
              <Icon name="x" size={16} />
            </button>
          </div>
        ) : null}
        <div className="flex items-end gap-2">
        {attachOpen ? (
          <button
            type="button"
            onClick={onToggleAttach}
            aria-label="Close photo options"
            className="btn btn-soft grid h-11 w-11 shrink-0 place-items-center !px-0"
          >
            <Icon name="x" size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleAttach}
            disabled={sendDisabled || recording}
            aria-label="Attach a photo"
            aria-expanded={attachOpen}
            className="btn btn-soft grid h-11 w-11 shrink-0 place-items-center !px-0 disabled:opacity-40"
          >
            <Icon name="link" size={18} />
          </button>
        )}
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => {
            // Local only: this setDraft re-renders the composer and
            // nothing else — the thread never hears about a keystroke.
            draftRef.current = e.target.value;
            setDraft(e.target.value);
            resizeTextarea(e.target);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder={placeholder}
          aria-label="Message OmniCiv"
          // Typing stays possible while an answer is being worked on:
          // the field was disabled while busy, so a fill attempt that
          // landed mid-turn failed and had to be retried (live
          // 2026-12-04, twice). Sending still waits — onSend returns
          // false while busy, and the Send button stays disabled.
          disabled={recording}
          className="h-11 min-w-0 flex-1 resize-none rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-60"
        />
        {recording ? (
          <button
            type="button"
            onClick={() => onStopRecording(false)}
            aria-label="Stop recording"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-danger text-white"
          >
            <Icon name="square" size={16} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onStartRecording()}
            disabled={sendDisabled}
            aria-label="Ask by voice"
            className="btn btn-soft grid h-11 w-11 shrink-0 place-items-center !px-0 disabled:opacity-40"
          >
            <Icon name="mic" size={18} />
          </button>
        )}
        <button
          type="button"
          onClick={sendClickHandler}
          onPointerDown={sendPressDownHandler}
          onPointerUp={sendPressUpHandler}
          onPointerCancel={sendPressCancelHandler}
          disabled={sendDisabled || recording || (!draft.trim() && !pendingPhoto)}
          aria-label="Send"
          className="btn btn-primary grid h-11 w-11 shrink-0 place-items-center !px-0 disabled:opacity-40"
        >
          <Icon name="arrow-right" size={18} />
        </button>
        </div>
      </div>
    );
  }),
);
