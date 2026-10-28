export type CalculationReferenceIndex = { prefix: string; sources: string[] };

export function CalculationReferences({
  prefix,
  sources,
}: CalculationReferenceIndex) {
  if (!sources.length) return null;
  return (
    <div
      className="space-y-1 text-xs text-muted"
      aria-label="Calculation references"
    >
      <p className="font-medium">
        {sources.length === 1 ? "Reference" : "References"}
      </p>
      <ol className="space-y-1">
        {sources.map((source, i) => (
          <li
            key={source}
            id={`${prefix}-ref-${i + 1}`}
            tabIndex={-1}
            className="flex scroll-mt-20 gap-2 break-words"
          >
            <span className="shrink-0 font-medium">[{i + 1}]</span>
            <span className="min-w-0">{source}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
