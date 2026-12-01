---
inclusion: always
---

# Unattended builds

These rules apply when Kiro builds and nobody is watching.

- Follow the specs task list, one task at a time. Tick each task when it's done.
- Property test tasks are required. Don't skip them.
- The tests must pass before every commit.
- Never edit approved requirements or design.
- Never weaken a test to make it pass.
- If stuck, stop and say why.
- A build may push its feature branch.
- A build may merge into master and push master only once every task is ticked and the tests pass.
- Never force push.
- Never publish or deploy.
- Never start the publish workflow, tonight or ever. Only Tony starts it. Running it from the command line (`gh workflow run`, `gh api` or any other way) counts as publishing, and is off limits.
