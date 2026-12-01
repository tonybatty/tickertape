import type { AppName } from "./names.js";
import { appBase, SITE_SETTING } from "./paths.js";
import type { SiteSetting } from "./site-setting.js";
import type { Result } from "./types.js";

export interface ManifestIcon {
  /** The full path of the icon file, under the app's base. */
  src: string;
  /** For example `192x192`. */
  sizes: string;
  type: string;
  purpose?: string;
}

export interface ManifestOptions {
  name: string;
  shortName: string;
  themeColor: string;
  backgroundColor: string;
  icons: ManifestIcon[];
}

export interface Manifest {
  id: string;
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: "standalone";
  theme_color: string;
  background_color: string;
  icons: ManifestIcon[];
}

/** The manifest of one app. `id`, `start_url` and `scope` are all the app's base, so it never reaches the other app. */
export function manifestFor(
  app: AppName,
  options: ManifestOptions,
  setting: SiteSetting = SITE_SETTING,
): Result<Manifest> {
  const base = appBase(app, setting);
  for (const size of ["192x192", "512x512"]) {
    if (!options.icons.some((icon) => icon.sizes.split(/\s+/).includes(size))) {
      return { ok: false, field: "icons", message: `The ${app} manifest needs an icon of size ${size.split("x")[0]}. Add one and build again.` };
    }
  }
  for (const icon of options.icons) {
    if (!icon.src.startsWith(base)) {
      return { ok: false, field: "icons", message: `The icon ${icon.src} is outside ${base}. Move it into the app's own folder.` };
    }
  }
  return {
    ok: true,
    value: {
      id: base,
      name: options.name,
      short_name: options.shortName,
      start_url: base,
      scope: base,
      display: "standalone",
      theme_color: options.themeColor,
      background_color: options.backgroundColor,
      icons: options.icons,
    },
  };
}
