# components/ui — design-system primitives

Theme-aware, accessible primitives (shadcn/ui-based) mapped to the tokens in
`src/styles/globals.css`. See `docs/UI_DESIGN.md` §7.1.

Planned primitives: Button, Input, Select, Combobox, Checkbox, Radio, Switch,
Textarea, Tabs, Tooltip, Toast, Dialog, **Sheet** (bottom/side), Card, Badge/Chip,
Table, Skeleton, Progress, Stepper, Breadcrumb, Avatar, EmptyState, Alert/Callout.

Rules:
- No hard-coded colors — use token utilities (`bg-surface`, `text-muted`, …).
- Every interactive element is keyboard-accessible with a visible focus ring.
- Touch targets ≥ 44×44px; modals become bottom sheets on mobile.
