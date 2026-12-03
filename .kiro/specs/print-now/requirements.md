# Requirements: Print now

A scheduled job opens a link and gets a printed receipt with nobody at the keyboard. The Morning Paper opens with `print=now` and prints today's paper. The Story dispenser opens with `print=now` and prints one story. Without `print=now` nothing changes.

## Glossary

- **Print_Now**: the address of the page has the query parameter `print` with the exact value `now`.
- **Allowed_Printer**: a USB device the browser already has permission for, listed by `navigator.usb.getDevices()`.
- **Chooser**: the browser's printer picker, opened by `navigator.usb.requestDevice()`. A browser opens it only after a click.
- **Screen_Printer**: the on-screen printer of the kit.
- **Fallback_Note**: a short calm note that the real printer was not found.

## Requirements

### 1. Starting

1. WHEN the Morning Paper opens with Print_Now, THE page SHALL build today's paper as it normally does, wait until the paper is ready, and then print it once with no click.
2. WHEN the Story dispenser opens with Print_Now, THE page SHALL act as if the shelf had been tapped, and print that story once with no click.
3. THE Story dispenser SHALL read the shelf from the parameter `shelf` when it is `1`, `3` or `5`, and SHALL use shelf 5 when `shelf` is missing or has any other value.
4. IF the chosen shelf would offer a choice because it is empty, THEN THE Story dispenser SHALL take the first choice offered and print that story.
5. THE page SHALL treat only the exact value `now` as Print_Now. `print=NOW`, `print=1` and `print=` SHALL NOT start a print.
6. THE paper is ready WHEN its data has been fetched or its fallbacks have settled, and its build is done.

### 2. Which printer

1. THE page SHALL look for an Allowed_Printer with `navigator.usb.getDevices()` and use it when one exists.
2. THE page SHALL NOT call `requestDevice` or open the Chooser in Print_Now mode.
3. IF no Allowed_Printer exists, or printing to it fails, THEN THE page SHALL print on the Screen_Printer and show the Fallback_Note.
4. THE Fallback_Note SHALL use plain words, with no raw error text and no error code.
5. WHEN the real printer printed the whole receipt, THE page SHALL NOT show the Fallback_Note.

### 3. Nobody looking

1. THE page SHALL send the dots to the printer as soon as the document is built, using timers and promises only.
2. THE page SHALL NOT wait for `requestAnimationFrame`, for page visibility or for the press feed animation before sending to the real printer.
3. WHEN the job ends, THE page SHALL close the printer device, so the same tab or a new tab can print again.

### 4. Once only

1. THE page SHALL start Print_Now at most once, also when the page code runs twice (a double mount).
2. WHEN the print has ended, THE page SHALL remove `print=now` from the address with `history.replaceState` and keep every other parameter and the hash.
3. WHEN the page is reloaded at the cleaned address, THE page SHALL NOT print.

### 5. Unchanged without Print_Now

1. WITHOUT Print_Now, THE page SHALL NOT print by itself, SHALL NOT read the printer list, and SHALL print only after the person presses the button, exactly as before.

### 6. Documentation

1. THE README SHALL say in one short paragraph that Kiro Crew runs a schedule that opens the links at 7am and at bedtime, so the morning paper and a bedtime story print by themselves.

## Roadmap answers

Tony's request for this group is in `.worktrees/ROUND5-REQUEST.md`, Group B. Each sentence of it maps to a requirement:

| Request | Requirement |
| --- | --- |
| Morning Paper builds, waits, prints once | 1.1, 1.6 |
| Story dispenser acts as the 5 minute shelf, or `shelf=1\|3\|5` | 1.2, 1.3 |
| An empty shelf takes the first choice | 1.4 |
| Use the allowed printer, never the chooser | 2.1, 2.2 |
| Fall back to the on-screen printer with a calm note | 2.3, 2.4, 2.5 |
| Works in a background tab or with the screen off | 3.1, 3.2 |
| Let go of the printer | 3.3 |
| Remove `print=now`, no second print | 4.1 to 4.3 |
| Nothing changes without `print=now` | 5.1 |
| One README paragraph | 6.1 |
