# Design Document

## Overview

One README block and a change to two tests in `kit/core/test/judge-pack/judge-pack.test.ts`. No code outside tests. The block sits under the opening paragraphs of `README.md`:

```
<!-- live-site-link:start -->
Live site: (add link)
<!-- live-site-link:end -->

<!-- video-link:start -->
Video: (add link)
<!-- video-link:end -->
```

Tony replaces `(add link)` with a link and deletes the "no live link yet" line in "Not built yet".

The test file gets a helper `marked(name)` that returns the text between the two comments of a marker, or fails if the marker is missing or appears more than once. The old "Property 4" tests in that file are replaced by the properties below. The old tests are not weakened: each check they made is kept or made stricter, and the same file holds the new ones.

## Correctness properties

### Property 1: Each place exists once and is well formed
The README has one of each marker. Each holds one line that is the Placeholder or the label followed by one `https` link. Validates: Requirements 1.1 to 1.3.

### Property 2: No link outside its place
With both markers cut out, the README has no `github.io`, `youtube.com`, `youtu.be` or `vimeo.com` link, and the part before "Not built yet" has no word "video". Validates: Requirements 2.1, 2.2.

### Property 3: The missing-link line matches the marker
"no live link yet" is in the README if and only if the Live_Marker holds the Placeholder. "not published" or "not a published package" is in the README. Validates: Requirements 3.1 to 3.3.

## Testing

Tests are `kit/core/test/judge-pack/judge-pack.test.ts`, `Property 4` describe block, renamed `Property 4: No untrue claim (amended by judge-pack-links)`. Each test is named after its property. The test run is `pnpm test`.
