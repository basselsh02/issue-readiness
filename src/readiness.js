// Issue readiness checker: pure logic, no Forge dependency, so it can be tested offline.
const has = (re, t) => re.test(t || "");

function checkIssue(issue) {
  const f = issue.fields || {};
  const type = (f.issuetype && f.issuetype.name || "").toLowerCase();
  const text = `${f.summary || ""}\n${f.description || ""}`;
  const desc = f.description || "";
  const findings = [];
  const add = (id, ok, label, hint) => findings.push({ id, ok, label, hint: ok ? "" : hint });

  add("description", desc.trim().length >= 40, "Has a real description",
      "Describe the problem or goal in at least a few sentences.");

  if (type === "bug") {
    add("repro", has(/(steps to reproduce|repro|1\.\s|step 1)/i, desc), "Reproduction steps",
        "Add numbered steps to reproduce the bug.");
    add("expected", has(/(expected|should)/i, desc) && has(/(actual|instead|but)/i, desc),
        "Expected vs actual behavior", "State what you expected and what happened instead.");
    add("env", has(/(version|browser|os\b|environment|chrome|firefox|ios|android|windows|mac)/i, desc),
        "Environment or version", "Say which version, browser or OS it happens on.");
  } else {
    add("acceptance", has(/(acceptance criteria|given .* when .* then|\[ \]|- \[ \]|definition of done)/is, desc),
        "Acceptance criteria", "Add acceptance criteria, e.g. Given/When/Then or a checklist.");
    add("scope", has(/(out of scope|scope|not included)/i, desc) || desc.length > 200,
        "Scope is clear", "Say what is in and out of scope.");
  }

  const links = f.issuelinks || [];
  const mentionsDep = has(/(depends on|blocked by|waiting (on|for)|requires)/i, text);
  add("dependency", !mentionsDep || links.length > 0, "Dependencies are linked",
      "The text mentions a dependency but no issue is linked. Link the blocking issue.");

  add("assignee_or_estimate", !!(f.assignee || f.timeestimate || f.customfield_storypoints),
      "Owner or estimate set", "Set an assignee or an estimate before sprint planning.");

  const failed = findings.filter(x => !x.ok);
  const score = Math.round(100 * (findings.length - failed.length) / findings.length);
  return { key: issue.key, score, ready: failed.length === 0, findings,
           checklist: failed.map(x => `- [ ] ${x.label}: ${x.hint}`).join("\n") };
}

module.exports = { checkIssue };

// --- Actions on a finding -------------------------------------------------

// A comment body an engineer can post on the issue: the score, what failed, and
// a checklist of exactly those gaps.
function buildFixComment(result) {
  const failed = result.findings.filter(f => !f.ok);
  const lines = [];
  lines.push(`Issue readiness: ${result.score}/100${result.ready ? " (ready)" : ""}`);
  if (failed.length) {
    lines.push("");
    lines.push("Still missing before this can be picked up:");
    for (const f of failed) lines.push(`* [ ] ${f.label} - ${f.hint}`);
  }
  return lines.join("\n");
}

// A description skeleton with the failing sections stubbed out. It reuses the
// text that is already there and adds empty headings, so the author fills in
// facts rather than a blank page. It never invents content.
function draftDescriptionTemplate(issue) {
  const f = issue.fields || {};
  const type = (f.issuetype && f.issuetype.name || "").toLowerCase();
  const existing = (f.description || "").trim();
  const out = [];
  if (existing) { out.push("## Context"); out.push(existing); }
  if (type === "bug") {
    out.push("", "## Steps to reproduce", "1. ", "2. ");
    out.push("", "## Expected behaviour", "");
    out.push("", "## Actual behaviour", "");
    out.push("", "## Environment", "Version / browser / OS: ");
  } else {
    out.push("", "## Acceptance criteria", "- [ ] ");
    out.push("", "## Out of scope", "");
  }
  return out.join("\n").trim() + "\n";
}

module.exports.buildFixComment = buildFixComment;
module.exports.draftDescriptionTemplate = draftDescriptionTemplate;
