import Resolver from "@forge/resolver";
import api, { route } from "@forge/api";
import { checkIssue } from "./readiness";
const resolver = new Resolver();
resolver.define("getReadiness", async ({ context }) => {
  const key = context.extension.issue.key;
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}`);
  const issue = await res.json();
  return checkIssue(issue);
});
export const handler = resolver.getDefinitions();
