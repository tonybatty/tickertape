import { defineComponent, h, type PropType } from "vue";

// The shared header and footer of the three pages (machine-frame spec). Styles are in newspaper.css.

export type FramePage = "site" | "stories" | "paper";

export interface FrameLinks {
  site: string;
  stories: string;
  paper: string;
}

const LABELS: ReadonlyArray<readonly [FramePage, string]> = [
  ["site", "Site"],
  ["stories", "Story dispenser"],
  ["paper", "Morning Paper"],
];

export const FrameHeader = defineComponent({
  name: "FrameHeader",
  props: {
    current: { type: String as PropType<FramePage>, required: true as const },
    links: { type: Object as PropType<FrameLinks>, required: true as const },
  },
  setup(props) {
    return () =>
      h("header", { class: "tt-header" }, [
        h("div", { class: "tt-header__inner" }, [
          h("a", { class: "tt-brand", href: props.links.site }, "Tickertape"),
          h(
            "nav",
            { class: "tt-nav", "aria-label": "Tickertape" },
            LABELS.map(([page, label]) =>
              h(
                "a",
                {
                  class: page === "site" ? "tt-nav__link tt-nav__site" : "tt-nav__link",
                  href: props.links[page],
                  "aria-current": props.current === page ? "page" : undefined,
                },
                label,
              ),
            ),
          ),
        ]),
      ]);
  },
});

export const FrameFooter = defineComponent({
  name: "FrameFooter",
  props: { stamp: { type: String, required: true as const } },
  setup(props) {
    return () => h("footer", { class: "tt-footer" }, [h("p", { "data-slot": "build-stamp" }, props.stamp)]);
  },
});
