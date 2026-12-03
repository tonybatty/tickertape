import { defineComponent, h, type PropType } from "vue";
import type { ShownStory } from "../story.js";

/** The picture and title of the story that is printing. A story with no picture shows its title only. */
export const Cover = defineComponent({
  name: "StoryCover",
  props: { story: { type: Object as PropType<ShownStory>, required: true } },
  setup(props) {
    return () => {
      const picture = props.story.picture;
      return h("figure", { class: "cover", "data-testid": "cover" }, [
        picture === undefined
          ? null
          : h("img", {
              class: "cover-picture",
              alt: picture.caption,
              src: `data:image/png;base64,${picture.wide.data}`,
              width: picture.wide.width,
              height: picture.wide.height,
            }),
        h("figcaption", { class: "cover-title" }, props.story.title),
      ]);
    };
  },
});
