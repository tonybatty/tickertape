# Requirements Document

## Introduction

This is the last item of the finish-early list: polish. It has two parts. First, keyboard and screen reader checks on the Story dispenser, the Morning Paper and the playground, as Chromium tests, with a fix in the app for each check that fails. Second, a gallery page on the site, at `/tickertape/gallery/`, that shows every receipt piece in the everyday and the Halloween look at 58 mm.

It adds `site/gallery/index.html`, `site/src/gallery.ts`, `site/src/gallery-core.ts` and the tests named in the tasks. It changes `site/vite.config.ts` (a third page), `site/index.html` (one footer link) and the app files that a failing check points at. It adds one export to the kit, `COMPONENTS` in `kit/core/src/index.ts`, so the site can read the list by the package name. It does not touch `README.md` or `docs/`, except the one count line of `docs/write-up-facts.md` that the new spec folder and the new page change. It uses no accessibility test library and no network.

## Glossary

- **Apps_Under_Test**: the Story dispenser (`apps/stories`), the Morning Paper (`apps/brief`) and the playground (`site/playground`).
- **Control**: a button, link, switch, text box, select or other element a visitor can use.
- **Switch**: the Dark tales switch in the Story dispenser and the Daily Haunt switch in the Morning Paper.
- **Text_Copy**: the hidden text version of a receipt that the screen printer keeps beside its canvas.
- **Gallery**: the page `site/gallery/index.html`.
- **Piece**: one entry of `COMPONENTS` in `kit/core/src/components/index.ts`.
- **Look**: `everydaySkin` or `halloweenSkin`.

## Requirements

### Requirement 1: Every Control can be reached and used with the keyboard

**User Story:** As a visitor who does not use a mouse, I want to reach and use every Control with the keyboard.

#### Acceptance Criteria

1. THE Apps_Under_Test SHALL let Tab reach every visible Control, and SHALL set no `tabindex` above 0.
2. THE Tab order of each Apps_Under_Test SHALL follow the order of the Controls in the page, from top to bottom.
3. WHEN a Control has focus and the visitor presses Enter, or Space for a button or Switch, THE Control SHALL do what a click does.
4. THE Print buttons SHALL print a receipt when used with the keyboard alone.

### Requirement 2: Focus is always visible

**User Story:** As a visitor who uses the keyboard, I want to see where I am.

#### Acceptance Criteria

1. WHILE a Control has keyboard focus, THE Control SHALL show an outline or a shadow that is not none, with a width above 0.
2. THE check SHALL cover every Control that Tab reaches, with the Switch on and off.

### Requirement 3: Switches say whether they are on

**User Story:** As a screen reader user, I want to hear whether the Dark tales switch and the Daily Haunt switch are on.

#### Acceptance Criteria

1. THE Switch SHALL expose its state with `aria-checked` (or a native checked state), and SHALL show `true` or `false`, never nothing.
2. WHEN the visitor uses the Switch, THE state SHALL change at once, and the accessibility tree SHALL show the new state.

### Requirement 4: Every Control has a name

**User Story:** As a screen reader user, I want every Control to say what it does.

#### Acceptance Criteria

1. THE accessibility tree of each Apps_Under_Test SHALL give every button, link, switch, text box, select and check box a non-empty name.
2. THE accessibility tree SHALL show no Control with a name made only of symbols or punctuation.

### Requirement 5: The receipt is read from its text

**User Story:** As a screen reader user, I want to read the receipt that others see.

#### Acceptance Criteria

1. WHEN a receipt is on the screen printer, THE Text_Copy SHALL be in the accessibility tree and SHALL hold the receipt's text.
2. THE canvas of the screen printer SHALL be inside an element with `aria-hidden="true"`, so it is not read twice.
3. THE Text_Copy SHALL be there after the print, and SHALL change when the receipt changes.

### Requirement 6: The Gallery shows every Piece in both Looks

**User Story:** As a visitor, I want to see every receipt piece in both looks, with its name.

#### Acceptance Criteria

1. THE Site build SHALL write `gallery/index.html`, so that `/tickertape/gallery/` answers on its own and after a refresh.
2. THE Gallery SHALL show every Piece of `COMPONENTS`, in the everyday Look and in the Halloween Look, each with the Piece's name.
3. THE Gallery SHALL draw each Piece with the kit (`expand`, `layout`, `render` and the Look's `componentParts`) for the 58 mm paper of `GENERIC_58MM`, from the Piece's own `sample`. It SHALL make no network request.
4. WHEN the list `COMPONENTS` changes, THE Gallery SHALL change with it, with no second list to edit.
5. IF a Piece cannot be drawn, THEN THE Gallery SHALL say so in plain words next to its name and still show the others.
6. EACH drawing SHALL have a text name for a screen reader that holds the Piece's name and its Look.

### Requirement 7: The Gallery is part of the site

**User Story:** As a visitor, I want to find the Gallery and get back.

#### Acceptance Criteria

1. THE home page footer SHALL link to the Gallery, and THE Gallery SHALL link back to the home page.
2. THE Gallery SHALL show the build version in an element with `data-build-version`.
3. THE Gallery SHALL use the site's colours and fonts, in `site/src/style.css`, and its words SHALL follow `.kiro/steering/writing-style.md`.
4. THE assembled artifact SHALL contain `gallery/index.html` and `checkArtifact` SHALL find no defect.
5. THE Gallery, and the checks of Requirements 1 to 5 for it, SHALL pass the same keyboard and name checks as the other pages.

## Where each line of the finish-early item is covered

| Item 5 says | Requirement |
| --- | --- |
| A gallery page on the site showing every receipt piece in both looks | 6.1, 6.2, 6.3, 7.1 |
| Keyboard checks on both apps | 1.1 to 1.4, 2.1, 2.2 |
| Screen reader checks on both apps | 3.1, 3.2, 4.1, 4.2, 5.1 to 5.3 |
| The playground (the site's other interactive page) is checked too | 1 to 5 |
