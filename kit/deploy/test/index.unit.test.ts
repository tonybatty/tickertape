import { describe, expect, it } from "vitest";
import * as deploy from "../src/index.js";

const NAMES = [
  "readSiteSetting",
  "siteBase",
  "appBase",
  "withBase",
  "siteLink",
  "appLink",
  "siteAddress",
  "viteSettings",
  "readBuildVersion",
  "formatVersion",
  "parseVersion",
  "stampPage",
  "validateAppNames",
  "cacheName",
  "settingsKey",
  "ownsCache",
  "ownsKey",
  "clearOwnData",
  "emitWorker",
  "workerCacheName",
  "manifestFor",
  "registerWorker",
  "render404",
  "renderPlaceholder",
  "isReleaseBuild",
  "storiesForBuild",
  "assembleArtifact",
  "checkArtifact",
  "checkRef",
  "checkWorkflowText",
  "scanForPublishStarts",
  "scanForPagesEnable",
  "scanForBannedStorageCalls",
  "scanForNetworkUse",
  "runReleaseCheck",
  "formatReleaseCheck",
];

describe("package exports", () => {
  it("exports every public function of tasks 3 to 16", () => {
    for (const name of NAMES) expect(typeof (deploy as Record<string, unknown>)[name], name).toBe("function");
  });
});
