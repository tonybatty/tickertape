# Requirements: the video link

## Current behaviour

The README's marked video place reads "Video: (add link)", and the write-up has no video link. The README digit check reads the marked places as prose, so an address with a digit in it fails it, and the write-up checks allow no outside address outside Tony's own sections.

## Expected behaviour

1. THE README's marked video place SHALL read "Video: https://youtu.be/-6_UsmNL_dw". The judge-pack link-place property (Property 1 of the links checks) already allows an `https://` link there.
2. THE write-up SHALL name the same video once, on its own line `Video: [Tickertape on YouTube](https://youtu.be/-6_UsmNL_dw).` above "Summary for judges".
3. THE README digit and number-word checks SHALL skip the marked live-site and video places, which hold addresses and are checked by their own property.
4. THE write-up's link, outside-source and style checks SHALL skip that one video line, as they skip Tony's sections, and a check SHALL require the line to appear exactly once, above "Summary for judges".

## Unchanged behaviour

- No video or YouTube address may appear in the README outside its marked place.
- Every other write-up claim still needs a relative link to a file that exists.
