import type { PropType } from "vue";
import type { JobState } from "../job.js";
import { SCREEN_TEXT, type ScreenText } from "../text.js";

// Props that several Controls share. Every Control takes its words from one merged `text` prop.

export const textProp = { type: Object as PropType<ScreenText>, default: () => SCREEN_TEXT };
export const jobProp = { type: Object as PropType<JobState>, required: true as const };
