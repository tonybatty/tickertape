# Requirements Document

## Introduction

This spec amends Requirement 1.7 of `.kiro/specs/judge-pack/requirements.md`. That requirement says the README gives no live link and no video link. The site is about to be published and a video will be made, so the README needs a place for each link. The approved judge-pack spec is not edited. Where this spec and Requirement 1.7 differ, this spec wins.

Nothing here may claim what is not true. Until Tony adds a link, the README says the link is missing.

## Glossary

- **README**: `README.md` at the repository root.
- **Live_Marker**: the text between `<!-- live-site-link:start -->` and `<!-- live-site-link:end -->` in the README.
- **Video_Marker**: the text between `<!-- video-link:start -->` and `<!-- video-link:end -->` in the README.
- **Placeholder**: the visible line `Live site: (add link)` or `Video: (add link)`.

## Requirements

### Requirement 1: A marked place for each link

**User Story:** As Tony, I want one marked place for the live link and one for the video link, so that I can fill each in without touching other prose.

#### Acceptance Criteria

1. THE README SHALL hold exactly one Live_Marker and exactly one Video_Marker, each with its start and end comment.
2. THE Live_Marker SHALL hold one visible line that is either the Placeholder `Live site: (add link)` or `Live site: ` followed by one `https` link.
3. THE Video_Marker SHALL hold one visible line that is either the Placeholder `Video: (add link)` or `Video: ` followed by one `https` link.

### Requirement 2: No link outside its place

**User Story:** As a judge, I want no live or video link to appear anywhere but its marked place, so that every link I follow is the one Tony chose.

#### Acceptance Criteria

1. THE README SHALL hold no link to `github.io` or to a video site (`youtube.com`, `youtu.be`, `vimeo.com`) outside the Live_Marker and the Video_Marker.
2. THE README SHALL NOT use the word "video" before the Not built yet section, except inside the Video_Marker.

### Requirement 3: The missing-link line stays true

**User Story:** As a judge, I want the README never to say a link is missing when it is there.

#### Acceptance Criteria

1. WHILE the Live_Marker holds the Placeholder, THE README SHALL say "no live link yet".
2. WHILE the Live_Marker holds a link, THE README SHALL NOT say "no live link yet".
3. THE README SHALL keep saying that the kit is not published as a package.

### Requirement 4: A run audit part in the Facts_File

**User Story:** As Tony writing the write-up, I want the run counts taken from saved run records, so that the write-up says which agent, backend and model ran the nights.

#### Acceptance Criteria

1. THE Facts_File SHALL hold a part "Run audit from Kiro Crew's saved run records" between the part on specs and the part "Credits by stage".
2. THE part SHALL give a count by agent, backend and model, and SHALL link `records/2026-12-03-run-audit.md`, which lists every run.
3. WHERE a field is not held by the run store, THE part SHALL say "not recorded".
4. THE part SHALL say which count is right where the count differs from `records/2026-12-02-night-build.md`.

## Replaces

| Judge-pack requirement | Now |
| --- | --- |
| 1.7, first sentence (no live link, no video link) | 1.1 to 1.3, 2.1, 2.2 here |
| 1.7, second sentence (says no live link exists yet) | 3.1, 3.2 here |
| 1.7, kit not a published package | 3.3 here |
