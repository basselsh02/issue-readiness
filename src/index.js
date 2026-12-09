import Resolver from "@forge/resolver";
import api, { route } from "@forge/api";
import { checkIssue, buildFixComment, draftDescriptionTemplate, textToAdf } from "./readiness";

const resolver = new Resolver();

async function fetchIssue(key) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}`);
  if (!res.ok) throw new Error(`Could not read ${key}: ${res.status}`);
  return res.json();
}

// The panel: score and findings for the issue being viewed.
resolver.define("getReadiness", async ({ context }) => {
  const issue = await fetchIssue(context.extension.issue.key);
  return checkIssue(issue);
});

// Action: post the readiness checklist as a comment on the issue.
resolver.define("postChecklist", async ({ context }) => {
  const key = context.extension.issue.key;
  const result = checkIssue(await fetchIssue(key));
  const body = buildFixComment(result);
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}/comment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body: textToAdf(body) }),
  });
  if (!res.ok) return { ok: false, error: `Comment failed: ${res.status}`, body };
  const created = await res.json();
  return { ok: true, commentId: created.id, body, score: result.score };
});

// Action: replace the description with the same text plus stubbed sections for
// whatever is missing. Nothing is invented; the author fills the blanks.
resolver.define("applyTemplate", async ({ context }) => {
  const key = context.extension.issue.key;
  const issue = await fetchIssue(key);
  const result = checkIssue(issue);
  if (result.ready) return { ok: false, error: "Issue is already ready.", preview: "" };
  const preview = draftDescriptionTemplate(issue);
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { description: textToAdf(preview) } }),
  });
  if (!res.ok) return { ok: false, error: `Update failed: ${res.status}`, preview };
  return { ok: true, preview };
});

// Project page: every issue in the project, scored, worst first.
resolver.define("getRanking", async ({ context }) => {
  const projectKey = context.extension.project.key;
  const jql = `project = "${projectKey}" ORDER BY created DESC`;
  const res = await api.asUser().requestJira(
    route`/rest/api/3/search/jql?jql=${jql}&maxResults=50&fields=summary,description,issuetype,assignee,timeestimate,issuelinks`
  );
  if (!res.ok) return { error: `Could not read project issues: ${res.status}` };
  const data = await res.json();
  const rows = (data.issues || []).map(issue => {
    const r = checkIssue(issue);
    const first = r.findings.find(f => !f.ok);
    return { key: issue.key, summary: issue.fields.summary, score: r.score, topGap: first ? first.label : "" };
  }).sort((a, b) => a.score - b.score);
  return { rows: rows.slice(0, 10) };
});

export const handler = resolver.getDefinitions();
