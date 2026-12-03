# Design Document

## Overview

- Plates: `story-library/src/picture-plate.ts` gets `Treatment` (`crop`, `sharpen`, `lighten`), `cropBy`, `sharpenTone`, and the measures `blackBlockShare`, `blockContrast`, `darkestBand`. `story-library/src/plate-treatments.ts` lists the 58 mm treatments by story id. `story-library/scripts/pictures.ts` applies them at 58 mm only. `story-library/scripts/plate-metrics.ts` prints the numbers of every committed plate.
- Weather paragraph: `centreInk` in `apps/brief/src/receipt/broadsheet/compose.ts` moves the picture-and-text row so its ink is centred, before the credit line is stacked under it.
- Rain: `engraveRain` in `kit/core/src/engraving/weather.ts` reads where the cloud's ink is and starts and ends the strokes inside it.

## Correctness Properties

### Property 1: The opening paragraph's ink centre is the name plate's centre
For every edition and paper width, the weather block's ink centre is within 2 dots of the page centre, where the masthead is centred. _Validates: 2.1_ Test: `apps/brief/test/receipt/polish-details.test.ts`.

### Property 2: The rain's ink is inside the cloud's horizontal extent
For rain, drizzle, shower and storm codes in the four box sizes the paper uses. _Validates: 3.1_ Same test file.

### Property 3: Every 58 mm plate has light and dark, little near-black, and no dark band
Ink share, darkest 2 mm band, near-black share and block contrast are inside their limits for every plate. _Validates: 1.1 to 1.4_ Test: `story-library/test/pictures.unit.test.ts`.

## Testing Strategy

Tests read the committed plates and the drawn receipts. No network. The network is used only by `pnpm stories:pictures`.
