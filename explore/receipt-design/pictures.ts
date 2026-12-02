// Draws every standalone picture to PNG and measures it against the ink rule.
import { moonPhase } from "../../apps/brief/src/receipt/moon.js";
import * as art from "./art.js";
import { OUT, savePng, worstWindow, type Bmp } from "./lib.js";

export interface PictureEntry {
  file: string;
  title: string;
  note: string;
  bitmap: Bmp;
}

export function pictures(): PictureEntry[] {
  const moon = moonPhase("2026-12-02");
  return [
    { file: "pic-weather-drizzle.png", title: "Weather: drizzle", note: "Cloud outline and rain strokes, 144 by 112 dots.", bitmap: art.drizzleCloud() },
    { file: "pic-moon.png", title: `Moon: ${moon.phase}, ${moon.litPercent} percent lit`, note: "Lit side is paper, dark side is a stipple. 104 dots across.", bitmap: art.moonDisc(moon.ageDays, 100) },
    { file: "pic-sun-80.png", title: "Sunrise and sunset, 80 mm", note: "Dotted arc over a horizon. Times in the kit's body face.", bitmap: art.sunArc(528, "07:45", "15:54", "8 h 9 min") },
    { file: "pic-sun-58.png", title: "Sunrise and sunset, 58 mm", note: "The same drawing at 336 dots.", bitmap: art.sunArc(336, "07:45", "15:54", "8 h 9 min") },
    { file: "pic-tree.png", title: "Cherry tree", note: "Above the Jiu-Roku-Zakura story. 216 by 136 dots.", bitmap: art.cherryTree() },
    { file: "pic-ghost.png", title: "Ghost", note: "Above the Morning Paper's story. 64 by 80 dots.", bitmap: art.ghost() },
    { file: "pic-rule-diamond.png", title: "Ornament: diamond rule", note: "Between sections.", bitmap: art.diamondRule(528) },
    { file: "pic-rule-scallop.png", title: "Ornament: scallops", note: "A lace edge.", bitmap: art.scallop(528) },
    { file: "pic-rule-ghost.png", title: "Ornament: ghost rule", note: "End of a story.", bitmap: art.ghostRule(528) },
    { file: "pic-bunting.png", title: "Ornament: bunting", note: "Top of the paper.", bitmap: art.bunting(528) },
    { file: "pic-tab.png", title: "Inverse tab heading", note: "White on black, 20 mm or less of black.", bitmap: art.tabHeading(528, "Weather") },
    { file: "pic-tab-long.png", title: "Long heading (boxed)", note: "A label over 20 mm is boxed, not filled.", bitmap: art.tabHeading(528, "A minute's reading") },
  ];
}

export function writePictures(): { entry: PictureEntry; worst: number }[] {
  return pictures().map((entry) => {
    savePng(entry.file, entry.bitmap);
    return { entry, worst: worstWindow(entry.bitmap).worst };
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const { entry, worst } of writePictures()) console.log(entry.file, `${(worst * 100).toFixed(1)}%`);
  console.log("written to", OUT);
}
