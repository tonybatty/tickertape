import { execFile } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { main as assemble } from "../../../kit/deploy/scripts/assemble.js";

const run = promisify(execFile);

export const REPO = fileURLToPath(new URL("../../../", import.meta.url));

/** The environment the publish workflow gives its build job. The commit is a fixed sample so a run is repeatable. */
export const RELEASE_ENV: Record<string, string> = {
  TICKERTAPE_RELEASE: "1",
  TICKERTAPE_COMMIT: "0123456789abcdef0123456789abcdef01234567",
  TICKERTAPE_COMMIT_DATE: "2026-12-02",
};

// The Story dispenser is built without release mode. In release mode only reviewed stories ship, and none is reviewed
// yet (`pnpm stories:check --release` fails until Tony reviews), so the release dispenser has nothing to print.
// The release build is still proven to load and to say so, see the Prover.
const BUILDS = [
  { name: "site", folder: "site", release: true },
  { name: "stories", folder: "apps/stories", release: false },
  { name: "paper", folder: "apps/brief", release: true },
] as const;

/**
 * Build the site, the Story dispenser and the Morning Paper as the publish workflow does (`vite build` in each
 * package, in release mode), then assemble the three folders into `<scratch>/pages`. Returns that folder.
 */
export async function buildArtifact(scratch: string): Promise<string> {
  for (const b of BUILDS) {
    // Vitest sets NODE_ENV to "test", and the Story dispenser registers its worker only when it is a production build.
    const env: Record<string, string | undefined> = { ...process.env, ...RELEASE_ENV, NODE_ENV: "production" };
    if (!b.release) delete env["TICKERTAPE_RELEASE"];
    await run("pnpm", ["--filter", `./${b.folder}`, "exec", "vite", "build", "--outDir", join(scratch, b.name), "--emptyOutDir"], {
      cwd: REPO,
      env,
      maxBuffer: 20 * 1024 * 1024,
    });
  }
  const out = join(scratch, "pages");
  const code = assemble(BUILDS.map((b) => join(scratch, b.name)).concat(out), { ...RELEASE_ENV });
  if (code !== 0) throw new Error("The assembly script failed.");
  return out;
}

/**
 * Build the Story dispenser in release mode into `<scratch>/release/stories`, and return `<scratch>/release`, to be
 * served under the Base. With no reviewed story it must still load and say so.
 */
export async function buildReleaseStories(scratch: string): Promise<string> {
  const env = { ...process.env, ...RELEASE_ENV, NODE_ENV: "production" };
  const out = join(scratch, "release");
  await run("pnpm", ["--filter", "./apps/stories", "exec", "vite", "build", "--outDir", join(out, "stories"), "--emptyOutDir"], {
    cwd: REPO,
    env,
    maxBuffer: 20 * 1024 * 1024,
  });
  return out;
}
