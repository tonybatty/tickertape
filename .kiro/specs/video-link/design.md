# Design: the video link

- `README.md`: the line between `<!-- video-link:start -->` and `<!-- video-link:end -->` is the video address.
- `docs/kiro-writeup.md`: one `Video:` line after the opening paragraph.
- `kit/core/test/judge-pack/judge-pack.test.ts`: `prose()` drops the two marked places before the digit and number-word scans.
- `kit/core/test/judge-pack/writeup.test.ts`: `VIDEO_LINE` matches the one line; `withoutOwn()` drops it; a new property checks it appears once above "Summary for judges".

## Correctness properties

- Property 1 (requirements 1, 3): the README passes the digit, number-word and link-place checks with the video address in place.
- Property 2 (requirements 2, 4): the write-up holds the video line exactly once, above "Summary for judges", and passes the link, outside-source and style checks.
