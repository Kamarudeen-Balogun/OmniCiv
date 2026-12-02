"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { PracticeCategoryPicker } from "@/components/onboarding/PracticeCategoryPicker";
import { getRecentMethods, hasVisitedMethodsCatalog } from "@/lib/methods/method-lists";
import { practiceCategoryById, type PracticeCategoryId } from "@/lib/data/practice-categories";
import type { OnboardingProgress } from "@/lib/db/onboarding-progress";
import { updatePracticeCategoryAction } from "@/app/(app)/settings/actions";
import { useTour } from "@/lib/stores/tour";

/**
 * OnboardingChecklist — the first-run checklist that assigns the doing.
 * It replaces the old passive "Get started" card: instead of telling a new
 * user what exists, each item links where the thing is done and ticks itself
 * off when the user actually does it.
 *
 * Completion is derived from saved data, never from a click on the item:
 * the first four items come from the server (profile category, own project,
 * own analysis, lesson started — the seeded example project never counts);
 * the fifth — exploring the methods catalog — has no server trace, so it is
 * derived client-side from the browser's own records: a visit to the methods
 * catalog page (a flag set when the catalog mounts) or an entry in the
 * "recently used" list the catalog already keeps. Visiting the catalog
 * alone completes it — opening a method is not required.
 *
 * Dismissible (localStorage, per device, like the tour) and gone once every
 * item is done. The GuidedTour stays as the separate "show me around"
 * overlay — this card is the "do it" list; the tour is the map.
 */

const DISMISS_KEY = "omniciv:onboarding:v1";

export function OnboardingChecklist({ progress }: { progress: OnboardingProgress }) {
  const router = useRouter();
  const toast = useToast();
  const startTour = useTour((s) => s.start);
  const [dismissed, setDismissed] = useState(false);
  const [catalogDone, setCatalogDone] = useState(false);
  const [savingCategory, startSaving] = useTransition();
  const [categoryError, setCategoryError] = useState<string | null>(null);

  // Browser-local state after mount, so the server render never disagrees
  // with the first client paint (same pattern as the catalog's shortcuts).
  useEffect(() => {
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") setDismissed(true);
    } catch {
      /* unreadable storage — checklist simply shows */
    }
    setCatalogDone(getRecentMethods().length > 0 || hasVisitedMethodsCatalog());
  }, []);

  const category = practiceCategoryById(progress.category);

  const doneCount =
    (progress.category !== null ? 1 : 0) +
    (progress.hasOwnAnalysis ? 1 : 0) +
    (progress.hasOwnProject ? 1 : 0) +
    (progress.hasLessonStarted ? 1 : 0) +
    (catalogDone ? 1 : 0);
  const allDone = doneCount >= 5;

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode — the card just hides for this visit */
    }
    setDismissed(true);
  }

  function saveCategory(id: PracticeCategoryId | null) {
    if (id === null || savingCategory) return;
    setCategoryError(null);
    startSaving(async () => {
      const res = await updatePracticeCategoryAction(id);
      if (res.ok) {
        toast.success("Practice category saved", practiceCategoryById(id)?.name ?? "");
        router.refresh();
      } else {
        setCategoryError(res.error);
      }
    });
  }

  if (dismissed || allDone) return null;

  return (
    <section className="card mb-4 p-4 fade-in" aria-label="Your first steps">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Your first steps</h2>
          <p className="mt-0.5 text-xs text-muted">
            {doneCount} of 5 done — each one takes a couple of minutes.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={startTour}
            className="btn btn-ghost h-8 px-2.5 text-xs"
            title="Replay the guided tour of the dashboard"
          >
            Take the tour
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss the first-steps checklist"
            className="grid h-8 w-8 place-items-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      </div>

      <ol className="mt-3 space-y-1">
        {/* 1 — practice category. The picker sits inline until a choice is
            saved; afterwards the row shows the choice with a Change link. */}
        <li>
          <div className="flex items-start gap-3 rounded-lg px-1 py-2">
            <StepMark done={progress.category !== null} n={1} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                Pick your practice category{" "}
                {category ? (
                  <span className="font-normal text-muted">— {category.name}</span>
                ) : null}
              </p>
              <p className="text-xs text-muted">
                So the methods you know show up first in the catalog. You can change it any time in Settings.
              </p>
              {category ? (
                <Link href="/settings" className="mt-1 inline-block text-xs font-medium text-primary hover:underline">
                  Change in Settings
                </Link>
              ) : (
                <div className="mt-2">
                  <PracticeCategoryPicker
                    name="onboarding-category"
                    value={progress.category}
                    onChange={saveCategory}
                    disabled={savingCategory}
                  />
                  {savingCategory ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted">
                      <Icon name="activity" size={13} className="animate-spin" /> Saving…
                    </p>
                  ) : null}
                  {categoryError ? (
                    <p className="mt-2 text-xs text-danger">{categoryError}</p>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </li>

        <ChecklistRow
          n={2}
          done={progress.hasOwnAnalysis}
          icon="cpu"
          title="Run your first analysis"
          sub="Pick a method, enter values, get a cited result."
          href="/analyses/new"
        />
        <ChecklistRow
          n={3}
          done={progress.hasOwnProject}
          icon="projects"
          title="Save a project of your own"
          sub="Keep your analyses, datasets and reports together."
          href="/projects"
        />
        <ChecklistRow
          n={4}
          done={progress.hasLessonStarted}
          icon="learn"
          title="Start a lesson in Learn"
          sub="Learn by doing, with checks on the worked calculation."
          href="/learn"
        />
        <ChecklistRow
          n={5}
          done={catalogDone}
          icon="grid"
          title="Explore the methods catalog"
          sub="See everything OmniCiv can compute — live and planned."
          href="/methods"
        />
      </ol>
    </section>
  );
}

function StepMark({ done, n }: { done: boolean; n: number }) {
  if (done) {
    return (
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-primary-fg">
        <Icon name="check" size={14} />
      </span>
    );
  }
  return (
    <span className="mono mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">
      {n}
    </span>
  );
}

function ChecklistRow({
  n,
  done,
  icon,
  title,
  sub,
  href,
}: {
  n: number;
  done: boolean;
  icon: Parameters<typeof Icon>[0]["name"];
  title: string;
  sub: string;
  href: string;
}) {
  return (
    <li>
      <Link
        href={href as never}
        className="flex items-start gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-surface-2"
      >
        <StepMark done={done} n={n} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <Icon name={icon} size={15} className="shrink-0 text-faint" />
            {title}
            {done ? <span className="text-xs font-normal text-accent">Done</span> : null}
          </span>
          <span className="mt-0.5 block text-xs text-muted">{sub}</span>
        </span>
        <Icon name="arrow-right" size={15} className="mt-1 shrink-0 text-faint" />
      </Link>
    </li>
  );
}
