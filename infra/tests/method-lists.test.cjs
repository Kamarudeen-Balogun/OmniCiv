// Favourites vs recently-used separation (method-lists.ts).
// Regression guard for the 2026-12-03 report that Disinfection CT "appeared
// under FAVOURITES without any favourite click": running/opening a method
// must write ONLY the recent-methods key, and favouriting must write ONLY
// the favourites key — the two sections on the catalog page read different
// keys, so a run can never land a method under Favourites.
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const loadWeb = require("../scripts/web-runtime.cjs");

function freshStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    _dump: () => Object.fromEntries(store),
  };
}

let lists;
let storage;
beforeEach(() => {
  storage = freshStorage();
  globalThis.window = { localStorage: storage };
  delete require.cache[require.resolve("../../apps/web/src/lib/methods/method-lists.ts")];
  lists = loadWeb("lib/methods/method-lists.ts");
});

test("opening a method records it as recent only — never as a favourite", () => {
  lists.recordRecentMethod("disinfection-ct");
  lists.recordRecentMethod("pavement-traffic");
  assert.deepEqual(lists.getRecentMethods(), ["pavement-traffic", "disinfection-ct"]);
  assert.deepEqual(lists.getFavouriteMethods(), []);
  assert.deepEqual(Object.keys(storage._dump()), ["omniciv:recent-methods"]);
});

test("favouriting writes only the favourites key — never the recent list", () => {
  assert.equal(lists.toggleFavouriteMethod("disinfection-ct"), true);
  assert.deepEqual(lists.getFavouriteMethods(), ["disinfection-ct"]);
  assert.deepEqual(lists.getRecentMethods(), []);
  assert.deepEqual(Object.keys(storage._dump()), ["omniciv:favourite-methods"]);
});

test("the two lists stay independent across interleaved use", () => {
  lists.recordRecentMethod("disinfection-ct");
  lists.toggleFavouriteMethod("pavement-traffic");
  lists.recordRecentMethod("pavement-traffic");
  lists.toggleFavouriteMethod("disinfection-ct");
  assert.deepEqual(lists.getRecentMethods(), ["pavement-traffic", "disinfection-ct"]);
  assert.deepEqual(lists.getFavouriteMethods(), ["disinfection-ct", "pavement-traffic"]);
  // Un-favouriting removes from favourites only; recent is untouched.
  assert.equal(lists.toggleFavouriteMethod("disinfection-ct"), false);
  assert.deepEqual(lists.getFavouriteMethods(), ["pavement-traffic"]);
  assert.deepEqual(lists.getRecentMethods(), ["pavement-traffic", "disinfection-ct"]);
});

test("recent list caps at 6, most recent first, deduped", () => {
  for (const id of ["a", "b", "c", "d", "e", "f", "g"]) lists.recordRecentMethod(id);
  assert.deepEqual(lists.getRecentMethods(), ["g", "f", "e", "d", "c", "b"]);
  lists.recordRecentMethod("d");
  assert.deepEqual(lists.getRecentMethods(), ["d", "g", "f", "e", "c", "b"]);
});
