const { checkIssue } = require("../src/readiness");
const fx = require("./fixtures");
let bad = 0;
for (const t of fx) {
  const r = checkIssue(t);
  const fails = r.findings.filter(x => !x.ok).map(x => x.id).sort();
  const want = [...t.expect.failIds].sort();
  const ok = r.ready === t.expect.ready && JSON.stringify(fails) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"} ${r.key} score=${r.score} fails=[${fails}]`);
}
process.exit(bad ? 1 : 0);
