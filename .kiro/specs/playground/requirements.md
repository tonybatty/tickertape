# Requirements Document

## Introduction

The playground is a second page of the site, at `/tickertape/playground/`. A visitor edits a receipt document in a box. The screen printer prints it as they type. When the document is not valid, a message says so and the last good receipt stays on the screen. It uses no new kit part and no network.

This spec adds `site/playground/index.html`, `site/src/playground.ts`, `site/src/playground-core.ts`, `site/src/playground-examples.ts` and `site/src/playground-text.ts`. It changes `site/vite.config.ts` (a second page), `site/index.html` (one link) and the site's tests. It does not touch `README.md`, `docs/` or the kit.

## Glossary

- **Playground**: the page `site/playground/index.html`.
- **Box**: the text area where the visitor edits the document. The document is JSON.
- **Example**: a receipt document the visitor can load into the Box.
- **Last_Good_Receipt**: the receipt printed from the most recent valid document.
- **Message**: the text under the Box that says whether the document is valid.

## Requirements

### Requirement 1: The page is a real page

**User Story:** As a visitor, I want a link I can paste and a page that survives a refresh, so that I can share what I made.

#### Acceptance Criteria

1. THE Site build SHALL write `playground/index.html`, so that `/tickertape/playground/` answers on its own and after a refresh.
2. THE Playground SHALL link back to the site's home page, and the home page SHALL link to the Playground.
3. THE Playground SHALL show the site's build version in an element with `data-build-version`.
4. THE Playground SHALL use the site's colours and fonts, in `site/src/style.css`.
5. THE Playground SHALL make no network request, and use no storage and no service worker.

### Requirement 2: It prints as the visitor types

**User Story:** As a visitor, I want the receipt to change when I change the document.

#### Acceptance Criteria

1. WHEN the page opens, THE Playground SHALL put the hello document in the Box and print it on the screen printer.
2. WHEN the text in the Box changes and is then still for 300 ms, THE Playground SHALL check the document and, if it is valid, print it.
3. THE Playground SHALL print with `usePrinting` and `ScreenPrinter`, as the site's home page does, and make the receipt with the kit's `expand`, `layout` and `render` for the 58 mm paper of `GENERIC_58MM`.
4. THE Playground SHALL print each valid document at once, without the slow paper feed, so that the receipt follows the typing.

### Requirement 3: A clear message when the document is not valid

**User Story:** As a visitor, I want to know what is wrong and where.

#### Acceptance Criteria

1. IF the text is empty, THEN THE Message SHALL say the Box is empty and ask the visitor to type a document or load an Example.
2. IF the text is not JSON, THEN THE Message SHALL say so in plain words and say where it stopped, when the browser gives a position.
3. IF the kit's `expand` rejects the document, THEN THE Message SHALL give the kit's error text and name the place in plain words, such as "part 2, field text".
4. IF the kit's `layout` or `render` rejects the document, THEN THE Message SHALL give that error text.
5. IF the document is not valid, THEN THE Playground SHALL keep the Last_Good_Receipt on the screen and print nothing else.
6. THE Message SHALL say what happened, then what to do next as numbered steps, and SHALL never show a stack trace or an exception name.
7. WHEN the document is valid, THE Message SHALL say so.
8. THE Message SHALL sit in a `role="status"` element, so a screen reader hears it.

### Requirement 4: Examples

**User Story:** As a visitor, I want something to start from.

#### Acceptance Criteria

1. THE Playground SHALL offer four Examples: the hello receipt, a to-do list, a story stub and a small table, each with a button named "Load <name>".
2. WHEN the visitor loads an Example, THE Playground SHALL replace the Box text with it and print it.
3. EACH Example SHALL be a document that the kit accepts and lays out on 58 mm paper.
4. THE hello Example SHALL be the document of `site/src/hello-document.ts`.

### Requirement 5: Plain claims

1. THE Playground text SHALL follow `.kiro/steering/writing-style.md`: British English, short sentences, no dashes, no exclamation marks.
2. THE Playground SHALL claim nothing that is not true: it says the receipt is a screen preview for 58 mm paper and does not say it prints on a printer.

## Roadmap traceability

| Source | Requirement |
|---|---|
| Item 4b: a playground page on the site | 1.1, 1.2 |
| Tony edits a receipt document in a box | 2.1, 4.2 |
| The on-screen printer prints it as he types | 2.2, 2.3, 2.4 |
| A clear message when the document is not valid | 3.1 to 3.8 |
| It starts with the hello receipt | 2.1, 4.4 |
| Three or four examples to load | 4.1 to 4.3 |
