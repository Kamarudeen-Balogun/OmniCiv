/**
 * Re-export shim for the steel-design course's worked examples.
 *
 * Both examples are now engine-driven — the tension member from
 * struct.steel_tension and the bolted connection from
 * struct.steel_bolted_connection (one file per module, all code variants,
 * following the steel_beam pattern). The compression lesson reuses the
 * engine's COLUMN_BUCKLING_EC3_EXAMPLE, as before. Importers
 * (checkpoints.ts, steel-design-course.ts) keep importing from here so
 * nothing downstream changes.
 */
export {
  STEEL_TENSION_AISC_EXAMPLE,
  STEEL_TENSION_BS5950_EXAMPLE,
  STEEL_TENSION_EXAMPLE,
} from "./steel-tension-example";
export {
  STEEL_CONNECTION_AISC_EXAMPLE,
  STEEL_CONNECTION_BS5950_EXAMPLE,
  STEEL_CONNECTION_EXAMPLE,
} from "./steel-connection-example";
