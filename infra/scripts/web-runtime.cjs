// Load server-side web TypeScript in isolated maintenance/test processes.
// Uses the project's installed compiler; this is not part of the web runtime.
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const webRoot = path.resolve(__dirname, "../../apps/web");
const ts = require(path.join(webRoot, "node_modules/typescript"));
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, parent, ...args) {
  return resolve.call(
    this,
    name.startsWith("@/") ? path.join(webRoot, "src", name.slice(2)) : name,
    parent,
    ...args,
  );
};
const load = Module._load;
Module._load = function (name, ...args) {
  return name === "server-only" ? {} : load.call(this, name, ...args);
};
require.extensions[".ts"] = function (mod, filename) {
  mod._compile(
    ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText,
    filename,
  );
};
module.exports = (name) => require(path.join(webRoot, "src", name));
