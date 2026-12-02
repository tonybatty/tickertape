# Design Document

## Overview

```
Box text --debounce 300 ms--> checkDocument(text, GENERIC_58MM)
   JSON.parse -> expand(doc, componentParts(halloweenSkin), standardRegistry, undefined, context)
   -> layout -> render
 ok    -> usePrinting(...).print()   (the document is read by function, reduced motion on)
 error -> Message; the screen is not touched
```

`site/src/playground-core.ts` holds `checkDocument` and `describeErrors`. It has no DOM, so unit tests call it. `site/src/playground.ts` is the browser glue: it mounts the same `ScreenPrinter` and `usePrinting` as `site/src/main.ts`. `site/src/playground-examples.ts` holds the four Examples as data. `site/src/playground-text.ts` holds the words.

The site's Vite config gets a second input, `playground/index.html`. Its plugin fills the page's tokens and stamps the version. The home page gets one footer link, so its layout and its two cards do not change.

Prints are queued: a new print waits for the one before. Reduced motion is on for the Playground, so a print is one draw.

## Correctness properties

### Property 1: Every Example is accepted
For every Example, `checkDocument` returns ok on 58 mm paper. Validates: Requirements 4.1, 4.3.

### Property 2: The hello Example is the hello document
The text of the hello Example parses to `helloDocument`. Validates: Requirements 2.1, 4.4.

### Property 3: A bad document never throws and always gives a Message
For any text, `checkDocument` returns ok, or a Message that is not empty, has no dash and no exclamation mark, and holds no "Error:" or stack text. Validates: Requirements 3.1 to 3.6.

### Property 4: A Message names the place
For a valid Example with one part name broken, the Message names the part number. Validates: Requirement 3.3.

### Property 5: Typing prints, and a bad edit keeps the receipt
In Chromium, a valid edit changes the canvas to the new receipt, and a bad edit shows the Message and leaves the canvas as it was. Validates: Requirements 2.2, 2.3, 3.5, 3.7.

### Property 6: The page is in the build and the artifact
The site build has `playground/index.html` with a build version and links to the home page. The assembled artifact has no defect from `checkArtifact`. The home page links to the Playground. Validates: Requirements 1.1 to 1.3.

### Property 7: No network
In the browser test every request goes to 127.0.0.1. The source holds no `fetch(`, no storage and no worker. Validates: Requirement 1.5.

### Property 8: The words are plain
Every string in `playground-text.ts` passes the site's style rules. Validates: Requirement 5.
