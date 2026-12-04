# Requirements: One length choice from three

The 1, 3 and 5 minute keys on the Story dispenser looked like three big buttons, so each seemed to print. They only choose a length. Print story prints. This spec amends requirement 1.2 of `.kiro/specs/print-controls/` (morning fix 1f). It changes no receipt.

## Requirements

### 1. The control

1. THE Story dispenser's key panel SHALL show the three lengths as one segmented control: three joined options in a single rounded track, each at least 44 px tall, as tall as the old keys (64 px, 56 px on a phone).
2. THE options SHALL be flat. They SHALL have no raised key look and no drop shadow.
3. THE chosen option SHALL be filled in the accent colour (`--tt-key`) and SHALL carry a dot. THE other two SHALL be plain with a thin outline.
4. EXACTLY one option SHALL be chosen at all times. THE first choice SHALL be 5 minutes.
5. Print story SHALL stay the only control in the panel that looks like a button.
6. THE control SHALL look the same on a laptop and a phone, in the light and the dark look.
7. THE option text SHALL have a contrast of at least 4.5 to 1 against its own background, chosen and not chosen, in both looks.

### 2. Keyboard and screen readers

1. THE control SHALL be a radio group named "How long do you have?", made of native radio inputs. Each radio SHALL be named "1 minute", "3 minutes" or "5 minutes".
2. EXACTLY one radio SHALL be checked.
3. THE arrow keys SHALL move the choice. Tab SHALL leave the group for Print story.

### 3. Printing

1. PRESSING or arrowing to an option SHALL NOT start a print. No job SHALL start and the printer status SHALL stay idle.
2. Print story SHALL print a story of the chosen length.
3. WHEN the address has `print=now`, with `shelf=1`, `3` or `5`, THE page SHALL still print once with no click, as before.

## Request traceability

| Morning fix 1f line | Requirement |
| --- | --- |
| One segmented control, joined, rounded track, 44 px or more, flat | 1.1, 1.2 |
| Chosen filled in accent with a mark, others plain with outline, exactly one, 5 default | 1.3, 1.4 |
| Print story the only button | 1.5 |
| Radio group "How long do you have?", arrows, Tab | 2.1 to 2.3 |
| Laptop, phone, light, dark, contrast | 1.6, 1.7 |
| Pressing an option never starts a print; print=now kept | 3.1 to 3.3 |
