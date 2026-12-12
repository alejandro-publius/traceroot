// Run from a Traceroot checkout with both PR commits available, using Node 22.13+.
// Reads the two formatter definitions directly from Git. No installs or network calls.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { stripTypeScriptTypes } from "node:module";
import { mock } from "node:test";
import { readFileSync } from "node:fs";

const path = "frontend/ui/src/lib/utils.ts";
const revisions = {
  before: "229abe5151883a52f8f911938629a91b80742a5d",
  after: "cd7c90a144346c5491f0fa129480320eb08cfbdc",
};
const cases = [
  ["bad-date", "bad-date", "Invalid Date", "-"],
  ["invalid Date object", new Date(NaN), "Invalid Date", "-"],
  ["empty string", "", "-", "-"],
  ["null", null, "-", "-"],
  ["undefined", undefined, "-", "-"],
  ["5 min ago", "2026-12-10T17:55:00Z", "5 minutes ago", "5 minutes ago"],
  ["2 hours ago, UTC marker omitted", "2026-12-10T16:00:00", "2 hours ago", "2 hours ago"],
  ["yesterday", "2026-12-09T18:00:00Z", "yesterday", "yesterday"],
  ["1 hour ago, explicit offset", "2026-12-10T09:00:00-08:00", "1 hour ago", "1 hour ago"],
];
const rows = cases.map(([input]) => ({ input }));
for (const [phase, sha] of Object.entries(revisions)) {
  const source = process.argv.includes("--fixtures")
    ? readFileSync(phase + "/utils.ts", "utf8")
    : execFileSync("git", ["show", sha + ":" + path], { encoding: "utf8" });
  const definitions = ["parseAsUTC", "formatRelativeTime"].map((name) => {
    const start = source.indexOf("export function " + name + "(");
    const end = source.indexOf("\n}", start);
    assert(start >= 0 && end > start);
    return source.slice(start, end + 2);
  });
  const code = stripTypeScriptTypes(definitions.join("\n"));
  const { formatRelativeTime } = await import("data:text/javascript," + encodeURIComponent(code));
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-10T18:00:00Z") });
  try {
    cases.forEach(([label, input, before, after], index) => {
      const output = formatRelativeTime(input);
      assert.equal(output, phase === "before" ? before : after, phase + " " + label);
      rows[index][phase] = output;
    });
  } finally {
    mock.timers.reset();
  }
}
console.table(rows);
