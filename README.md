# Issue Readiness for Jira

A Forge app that scores how ready a Jira issue is to be worked on, right inside the issue view, tells the author exactly what to fix, and ranks a project's least ready issues.

Teams lose time on tickets that cannot be started: no acceptance criteria, no repro steps, no owner, no estimate, a dependency mentioned in the text but never linked. Issue Readiness checks the issue against the checks that matter for its type and shows a score out of 100 with a fix list. Nothing to configure, no data leaves Jira.

## What it does

**The issue panel** runs checks against the issue's own fields:

- Has a real description, not a one-liner.
- Bugs: reproduction steps, expected vs actual behaviour, environment or version.
- Stories and tasks: acceptance criteria (Given/When/Then or a checklist), and a clear scope.
- Dependencies: if the text says "blocked by" or "depends on" but no issue is linked, it flags the missing link.
- Owner or estimate set before the work enters a sprint.

Each failing check comes with a one-line hint. The score is the share of checks the issue passes.

**The issue action** ("Fix issue readiness", in the issue's ••• menu) offers two things:

- Post the checklist as a comment on the issue.
- Add the missing sections to the description: the existing text is kept and empty headings are added for what is missing.

**The project page** ("Issue readiness ranking") scores up to 50 issues in the project and lists the ten least ready, worst first, with the top missing item next to each.

## What it deliberately does not do

- It does not write tickets. The description action adds structure, not answers: headings go in empty, and the score does not move until a person fills them in. The checker ignores headings, empty steps, empty checkboxes and label-only lines, and reads the content inside each section, so the template earns nothing.
- It does not judge quality. The checks are pattern and section based, not a language model: a forty-word description that says nothing still passes the description check.
- It stores nothing and sends nothing outside Atlassian.

## Install

1. Open the installation link (Atlassian site admin required).
2. Open any issue in Jira. The readiness panel appears on the issue view; the action appears in the ••• menu; the ranking appears in the project navigation.
3. Nothing else to set up.

## How it is built

- Forge app: `jira:issuePanel`, `jira:issueAction`, `jira:projectPage`, all native UI Kit.
- `src/readiness.js`: the whole checking engine, pure functions with no Forge dependency, so it is tested offline with `node test/run.js`. It also flattens Jira's Atlassian Document Format to text and converts text back to ADF for writes.
- `src/index.js`: resolvers that read and write through `@forge/api` as the viewing user (`read:jira-work`, `write:jira-work`).
- `src/frontend/`: the panel, the action dialog and the project ranking.

## Tests

```
node test/run.js
```

Fixtures cover an empty ticket, a partially written one and a complete one, asserting the score and the exact set of failing checks. The engine is also exercised against an ADF description, a stubbed template (which must not raise the score) and a well-written bug.
