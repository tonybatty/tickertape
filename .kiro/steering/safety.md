---
inclusion: fileMatch
fileMatchPattern: ["**/*.sh", "**/*release*", "**/*deploy*", ".github/workflows/**"]
---

# Safety for shell, release and deploy work

Never do these without asking first:

- Force push.
- Rewrite history on the main branch.
- Delete anything outside build folders.
- Publish a package.
- Take the site down.

When in doubt, stop and ask.
