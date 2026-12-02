/**
 * DiagramViewToggle — the shared 2D/3D switch (GUARDRAILS.md §9): one view
 * at a time, never stacked, so a figure group takes one frame instead of
 * two. Two 44px halves, full width on a phone; the active half reads as the
 * pressed button (btn-primary + aria-pressed), the other as a plain button.
 * Reuses the `btn` + `aria-pressed` pattern Frame3DView already uses for its
 * view presets. Default is 2D — the clearer engineering view.
 */
export type DiagramView = "2d" | "3d";

export function DiagramViewToggle({
  view,
  onChange,
  label = "Diagram view",
}: {
  view: DiagramView;
  onChange: (view: DiagramView) => void;
  label?: string;
}) {
  return (
    <div className="flex w-full sm:w-auto" role="group" aria-label={label}>
      <button
        type="button"
        className={`btn h-11 flex-1 rounded-r-none sm:flex-none sm:px-5 ${
          view === "2d" ? "btn-primary" : "btn-ghost"
        }`}
        aria-pressed={view === "2d"}
        onClick={() => onChange("2d")}
      >
        2D
      </button>
      <button
        type="button"
        className={`btn h-11 flex-1 rounded-l-none sm:flex-none sm:px-5 ${
          view === "3d" ? "btn-primary" : "btn-ghost"
        }`}
        aria-pressed={view === "3d"}
        onClick={() => onChange("3d")}
      >
        3D
      </button>
    </div>
  );
}
