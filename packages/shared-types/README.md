# @omniciv/shared-types

Shared TypeScript contracts used by the web app and (conceptually) mirrored by
the services. The **source of truth** for compute I/O is the Pydantic schemas in
`services/compute`; those are exported to JSON Schema and generated into TS here.

`src/index.ts` holds the stable core shapes by hand: `Quantity`, `CalcStep`
(the Worked Calculation), `ComputeResult`, and `Provenance`.
