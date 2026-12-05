/**
 * Register the render-smoke loader (see smoke-render-loader.mjs).
 *
 * Run a render smoke with:
 *   npx tsx --import ./scripts/smoke-render-register.mjs --tsconfig ./tsconfig.json scripts/smoke-table-links.mts
 */
import { register } from "node:module";

register("./smoke-render-loader.mjs", import.meta.url);
