/** True only when `TICKERTAPE_RELEASE` is exactly the text `1`. The publish workflow sets it. */
export function isReleaseBuild(env: Record<string, string | undefined>): boolean {
  return env["TICKERTAPE_RELEASE"] === "1";
}

/**
 * Load the stories for this build. A release build leaves out every unreviewed story.
 * `loadStories` is passed in so this package does not import the story library.
 */
export function storiesForBuild<T>(
  env: Record<string, string | undefined>,
  loadStories: (options: { release: boolean }) => T,
): T {
  return loadStories({ release: isReleaseBuild(env) });
}
