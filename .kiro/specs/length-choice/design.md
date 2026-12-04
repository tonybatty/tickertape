# Design: One length choice from three

## Markup

`apps/stories/src/ui/dock.ts` renders `div.length[role=radiogroup][aria-labelledby=dock-title]`. Inside are three `label.length-option`, each holding a native `input[type=radio][name=length]` (checked when `chosen` equals its shelf) and a `span.length-face` with the dot (`aria-hidden`), `span.shelf-number` and `span.shelf-unit`. The input covers its label, invisible, so a click lands on it. `change` emits `shelf`. Native radios give the arrow keys, one tab stop and Tab to Print story.

## Style

`apps/stories/src/style.css`: `.length` is a three column grid with no gap. Options share borders (1 px, `--tt-hairline` mixed to `--tt-text-2`), the ends are rounded 14 px, no `box-shadow`. The checked face uses `--tt-key` and `--tt-key-text` and shows the dot. The focus ring is a 2 px outline inside the option.

## Words

`SCREEN_TEXT.shelfButton` and `shelfLabel` ("Choose a N minute story") are removed. The radio name is its visible text, "N minute(s)", from `SHELF_BUTTONS[].minutes`.

## Correctness properties

1. Property 1: a render holds three radios, one checked, 5 by default, in the order 1, 3, 5. Checks 1.4, 2.1, 2.2.
2. Property 2: a change emits `shelf` and never `print`. Checks 3.1.
3. Property 3: in a browser, arrow keys change the checked radio and no job starts. Checks 2.3, 3.1.
4. Property 4: computed style of an option has no box-shadow, height 64 px (56 px at 390) and the contrast of its text is 4.5 or more in four states and two looks. Checks 1.1, 1.2, 1.7.

## Checks changed

Listed in the record `records/2026-12-04-morning-1c.md`, section 1f.
