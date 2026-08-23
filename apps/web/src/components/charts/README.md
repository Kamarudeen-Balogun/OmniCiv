# components/charts — plot & data viz

Interactive charts (Recharts/visx) for the UI. Server-generated report plots
come from the compute engine (Matplotlib) instead — this folder is for on-screen,
responsive, theme-aware viz.

Key component: **PlotViewer** — responsive SVG, `max-width:100%`, pinch-zoom on
mobile, tap tooltips. Every plot must expose its underlying data ("view data" /
"export") so a chart can be independently re-plotted (docs/GUARDRAILS.md §4).

Domain plots: Mohr circles + failure envelope, compaction curve, grading curve,
network pressure map, moment/shear diagrams.
