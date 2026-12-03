import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { FrameFooter, FrameHeader, type FramePage } from "../src/vue/Frame.js";

// The machine-frame fixture: every shared piece in one page, for one look. Used by the unit tests and by the browser test.
const LINKS = { site: "/site/", stories: "/stories/", paper: "/paper/" };

const render = (component: object, props: object): Promise<string> => renderToString(createSSRApp({ render: () => h(component as never, props) }));

export async function frameFixtureHtml(look: "light" | "dark", current: FramePage = "stories"): Promise<string> {
  const header = await render(FrameHeader, { current, links: LINKS });
  const footer = await render(FrameFooter, { stamp: "Build 0123abc, 3 December 2026" });
  const switchRow = (on: boolean, label: string) =>
    `<button type="button" class="tt-switch" role="switch" aria-checked="${on}" data-sample="${on ? "on" : "off"}"><span>${label}</span><span class="tt-switch__slot"><span class="tt-switch__knob"></span></span><span class="tt-switch__state" aria-hidden="true">${on ? "On" : "Off"}</span></button>`;
  return `<!doctype html>
<html lang="en" data-look="${look}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Machine frame</title>
<link rel="stylesheet" href="/newspaper.css">
</head>
<body class="tt-desk">
${header}
<main class="tt-content">
<h1 class="tt-name tt-name--hero" data-sample="name-72">Tickertape</h1>
<h2 class="tt-name tt-name--title" data-sample="name-48">Story dispenser</h2>
<p class="tt-name" style="font-size:24px" data-sample="name-24">Tickertape</p>
<p class="tt-name" style="font-size:20px" data-sample="name-20">Tickertape</p>
<p>Body text at 16 px with a line height of 1.5, in the page sans.</p>
<p class="tt-secondary">Secondary text at 14 px.</p>
<p>
<button type="button" class="tt-button" data-sample="primary">Print paper</button>
<button type="button" class="tt-button" disabled data-sample="primary-disabled">Print paper</button>
<button type="button" class="tt-button tt-button--secondary" data-sample="secondary">Use my location</button>
</p>
<p>${switchRow(false, "Dark tales")} ${switchRow(true, "Dark tales")}</p>
<p><input type="text" aria-label="Sample field" value="A field"> <a href="/x" data-sample="link">A plain link</a></p>
</main>
${footer}
</body>
</html>
`;
}
