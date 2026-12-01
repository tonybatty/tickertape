# Tickertape: structure

## Layout

- `kit/`: the reusable printing kit.
  - core
  - web package
  - MCP server
  - power
  - station
- `apps/`: the two apps built on the kit.
  - `stories/`: the Story Dispenser.
  - `brief/`: the Morning Paper, at `/tickertape/paper/`. Its Halloween edition is the Daily Haunt.
- `story-library/`: the story library. It is not an app.
- `site/`: the site. It is not an app.
- `records/`: work records.

## Rules

- Apps import the kit by each package name, as an outside developer would. They don't reach into kit folders by path.
- Apps never fetch story text when they run.
- Each app keeps its saved settings under its own name, because the apps share one web address.
- Each app keeps its receipt-building code in a `receipt/` folder inside `src/`, for example `apps/stories/src/receipt/`.
