# Privacy policy: Issue Readiness for Jira

Last updated: 9 December 2026

Issue Readiness is a Forge app that runs inside Atlassian's platform.

## What the app accesses

When a user opens the issue panel, the app reads that single Jira issue using the Forge API, acting as the user who is viewing it. It can only read issues that user is already allowed to see. The app requests the `read:jira-work` scope and nothing else.

## What the app stores

Nothing. The app does not write to Forge storage, does not keep logs of issue content, and does not cache issue data. The score and the findings are computed in memory for the open panel and discarded when it closes.

## What the app sends outside Atlassian

Nothing. There is no external service, no analytics, no telemetry. All computation happens in the Forge function that serves the panel.

## Personal data

The app does not store personal data as Atlassian defines it: it does not copy or persist account IDs, names, emails or any other user reference.

## Contact

Questions about this app: bassel.02.w@gmail.com
