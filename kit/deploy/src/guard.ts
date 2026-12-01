import type { Failure } from "./types.js";

export const PUBLISH_REF = "refs/heads/master";

/** Only the master branch is published. Nothing else passes, not even a near match. */
export function checkRef(ref: string): { ok: true } | Failure {
  if (ref === PUBLISH_REF) return { ok: true };
  return {
    ok: false,
    field: "GITHUB_REF",
    message: `Cannot publish ${ref}. Only ${PUBLISH_REF} is published. Run the workflow from master.`,
  };
}
