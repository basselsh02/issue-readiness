// Issue readiness checker: pure logic, no Forge dependency, so it can be tested offline.

// Jira Cloud returns rich-text fields as Atlassian Document Format, not plain
// text. Flatten it so the checks work on what the reader sees.
function adfToText(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(adfToText).join("");
  let out = node.text ? node.text : "";
  if (node.content) {
    const inner = adfToText(node.content);
    const block = ["paragraph", "heading", "listItem", "codeBlock", "blockquote"].includes(node.type);
    out += block ? inner + "\n" : inner;
  }
  return out;
}

function plain(value) {
  return typeof value === "string" ? value : adfToText(value);
}

// Plain text back to ADF, for writing through the v3 API.
function textToAdf(text) {
  const paras = String(text).split(/\n+/).filter(p => p.trim());
  return {
    type: "doc",
    version: 1,
    content: paras.map(p => ({ type: "paragraph", content: [{ type: "text", text: p }] })),
  };
}

// Strip headings, empty numbered steps, empty checkboxes and label-only lines
// such as "Version / browser / OS:". What is left is content the author wrote,
// so a stubbed template does not pass the checks.
function bodyText(text) {
  return String(text)
    .split("\n")
    .filter(l => !/^\s*#+\s/.test(l))
    .filter(l => !/^\s*\d+\.\s*$/.test(l))
    .filter(l => !/^\s*-\s*\[\s*\]\s*$/.test(l))
    .filter(l => !/^\s*[A-Z][^.!?]{0,60}:\s*$/.test(l))
    .join("\n")
    .trim();
}

// Split a description into markdown sections so a check can look inside the
// section it cares about instead of anywhere in the text.
function sections(text) {
  const out = [];
  let cur = { title: "", lines: [] };
  for (const line of String(text).split("\n")) {
    const m = line.match(/^\s*#+\s*(.+?)\s*$/);
    if (m) {
      if (cur.title || cur.lines.join("").trim()) out.push(cur);
      cur = { title: m[1].toLowerCase(), lines: [] };
    } else {
      cur.lines.push(line);
    }
  }
  out.push(cur);
  return out;
}

function sectionContent(text, re, min) {
  const s = sections(text).find(x => re.test(x.title));
  if (!s) return "";
  const body = bodyText(s.lines.join("\n"));
  return body.length >= (min || 10) ? body : "";
}

const has = (re, t) => re.test(t || "");

function checkIssue(issue) {
  const f = issue.fields || {};
  const type = (f.issuetype && f.issuetype.name || "").toLowerCase();
  const full = plain(f.description);
  const body = bodyText(full);
  const text = `${f.summary || ""}\n${body}`;
  const findings = [];
  const add = (id, ok, label, hint) => findings.push({ id, ok, label, hint: ok ? "" : hint });

  add("description", body.length >= 40, "Has a real description",
      "Describe the problem or goal in at least a few sentences.");

  if (type === "bug") {
    const steps = sectionContent(full, /(steps to reproduce|repro)/, 8);
    add("repro", !!steps || has(/(steps to reproduce|repro|1\.\s+\S|step 1)/i, body), "Reproduction steps",
        "Add numbered steps to reproduce the bug.");

    const expected = sectionContent(full, /expected/, 8);
    const actual = sectionContent(full, /actual/, 8);
    const expectedOk = (!!expected && !!actual) ||
      (has(/(expected|should)/i, body) && has(/(actual|instead|but)/i, body));
    add("expected", expectedOk, "Expected vs actual behavior",
        "State what you expected and what happened instead.");

    const env = sectionContent(full, /(environment|version)/, 3);
    add("env", !!env || has(/(version|browser|os\b|chrome|firefox|safari|edge|ios|android|windows|mac|linux)/i, body),
        "Environment or version", "Say which version, browser or OS it happens on.");
  } else {
    const ac = sectionContent(full, /(acceptance|definition of done|done when)/, 8);
    add("acceptance", !!ac || has(/(acceptance criteria|given .* when .* then|\[ \]\s*\S|definition of done)/is, body),
        "Acceptance criteria", "Add acceptance criteria, e.g. Given/When/Then or a checklist.");

    const scope = sectionContent(full, /(out of scope|scope)/, 5);
    add("scope", !!scope || has(/(out of scope|scope|not included)/i, body) || body.length > 200,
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

// A comment body an engineer can post on the issue: the score and a checklist.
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

// A description skeleton with the failing sections stubbed. It keeps the text
// that is already there and adds empty headings, so the author fills in facts
// rather than a blank page. It never invents content.
function draftDescriptionTemplate(issue) {
  const f = issue.fields || {};
  const type = (f.issuetype && f.issuetype.name || "").toLowerCase();
  const existing = plain(f.description).trim();
  // A section that is already there is left alone, so running the action twice
  // does not duplicate headings.
  const has = (title) => existing.toLowerCase().includes("## " + title.toLowerCase());
  const out = [];
  if (existing && !has("Context")) out.push("## Context");
  if (existing) out.push(existing);
  const blocks = type === "bug"
    ? [["Steps to reproduce", ["1. ", "2. "]], ["Expected behaviour", [""]], ["Actual behaviour", [""]], ["Environment", ["Version / browser / OS: "]]]
    : [["Acceptance criteria", ["- [ ] "]], ["Out of scope", [""]]];
  for (const [title, lines] of blocks) {
    if (has(title)) continue;
    out.push("", "## " + title, ...lines);
  }
  return out.join("\n").trim() + "\n";
}

module.exports = { checkIssue, buildFixComment, draftDescriptionTemplate, textToAdf, adfToText, bodyText };
