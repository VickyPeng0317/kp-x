import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const dataMatch = html.match(
  /<script id="beyblade-data" type="application\/json">([\s\S]*?)<\/script>/
);

assert.ok(dataMatch, "index.html embeds beyblade data as JSON");

const rows = JSON.parse(dataMatch[1]);
const scripts = [...html.matchAll(/<script(?:\s(?!id="beyblade-data")[^>]*)?>([\s\S]*?)<\/script>/g)];

assert.ok(scripts.length > 0, "index.html includes application JavaScript");
assert.doesNotThrow(
  () => new Function(scripts.at(-1)[1]),
  "application JavaScript parses without syntax errors"
);

function makeElement(textContent = "") {
  return {
    textContent,
    innerHTML: "",
    value: "",
    dataset: {},
    classList: { remove() {}, toggle() {} },
    setAttribute() {},
    addEventListener() {},
    focus() {},
  };
}

const elements = {
  "beyblade-data": makeElement(dataMatch[1]),
  searchInput: makeElement(),
  clearButton: makeElement(),
  results: makeElement(),
  statusText: makeElement(),
  quickFilters: makeElement(),
  totalCount: makeElement(),
};

const documentMock = {
  getElementById(id) {
    return elements[id] ?? makeElement();
  },
  querySelectorAll() {
    return [];
  },
};

const app = new Function("document", `${scripts.at(-1)[1]}; return { DATA, matches };`)(documentMock);

assert.equal(rows.length, 302, "all rows from all.md are embedded");
assert.deepEqual(
  rows.find((row) => row.code === "CX-18-01"),
  { code: "CX-18-01", name: "腕龍鞭打", ratchet: "5-70", bit: "NR" },
  "CX-18-01 keeps the expected converted values"
);

const byCode = rows.filter((row) => row.code.includes("CX-18"));
assert.equal(byCode.length, 3, "code search can find the CX-18 variants");

const byRatchet = rows.filter((row) => row.ratchet === "5-70");
assert.ok(byRatchet.some((row) => row.code === "CX-18-01"), "ratchet search finds CX-18-01");

const byBit = rows.filter((row) => row.bit === "NR");
assert.equal(byBit.length, 3, "bit search finds the NR list");
const exactNBits = rows.filter((row) => row.bit === "N");
const substringNBits = rows.filter((row) => row.bit.includes("N"));
assert.ok(substringNBits.length > exactNBits.length, "fixture contains longer bit codes that include N");
assert.equal(
  app.DATA.filter((row) => app.matches(row, "bit", "N")).length,
  exactNBits.length,
  "bit search for N should only match exact N values"
);

const byName = rows.filter((row) => row.name.includes("腕龍"));
assert.equal(byName.length, 3, "name search finds the 腕龍 list");
