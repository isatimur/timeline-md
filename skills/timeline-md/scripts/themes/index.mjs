// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import swiss from './swiss.mjs';
import navy from './navy.mjs';
import startup from './startup.mjs';
import museum from './museum.mjs';
import blueprint from './blueprint.mjs';

export const THEMES = Object.fromEntries([swiss, navy, startup, museum, blueprint].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'swiss';
