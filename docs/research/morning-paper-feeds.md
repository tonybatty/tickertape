# Morning Paper: the feed check

Checked on 1 December 2026 at 23:29 UTC, from the machine that ran the research, with `curl`. This is research, done once. No test uses the network.

## Wikipedia featured feed (news and "On this day")

Request:

```
curl -s -D - -o /dev/null -H "Origin: https://example.org" https://api.wikimedia.org/feed/v1/wikipedia/en/featured/2026/12/01
```

- Status: `HTTP/2 200`.
- Header: `access-control-allow-origin: *`. A page on any site can read the answer.
- Key: none was sent and none was asked for.
- Body: the top-level keys were `tfa`, `mostread`, `image`, `news`, `onthisday` and `dyk`. `news` held 4 items, each with `story` (an HTML string) and `links`. `onthisday` held 18 items, each with `text` and `year`. The app reads only `news[].story`, `onthisday[].text` and `onthisday[].year`.
- The request the page makes is a simple GET with no custom header, so the browser sends no preflight.

Licence of Wikipedia's text, read from https://en.wikipedia.org/wiki/Wikipedia:Copyrights on the same night:

- Most of Wikipedia's text is under CC BY-SA 4.0 (Creative Commons Attribution-ShareAlike 4.0 International), and also the GFDL.
- Reuse needs credit to the authors (a link or URL to the page is usually enough), a note that the text was changed when it was changed, the same licence for the changed text, and a licensing notice with a link to the licence: https://creativecommons.org/licenses/by-sa/4.0/
- The paper prints `News from Wikipedia, CC BY-SA 4.0. Headlines are shortened.` That gives the credit, names the licence and says the text was changed. A paper cannot carry a hyperlink, so the licence address and the source are in `NOTICE` and on the page. Tony may want the licence address printed on the paper too; it is not, tonight.

Verdict: usable, because the feed answers with status 200 and `access-control-allow-origin: *`, needs no key, and CC BY-SA 4.0 allows this use with the credit line the paper prints.

## Open-Meteo forecast (weather)

Request:

```
curl -s -D - -o /dev/null -H "Origin: https://example.org" "https://api.open-meteo.com/v1/forecast?latitude=51.51&longitude=-0.13&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=Europe%2FLondon&start_date=2026-12-02&end_date=2026-12-02"
```

- Status: `HTTP/1.1 200 OK`.
- Header: `access-control-allow-origin: *`.
- Key: none.
- Licence: the data is under CC BY 4.0, and the free API is for non-commercial use (design.md, Research 11). Tickertape is non-commercial. The paper prints `Weather data by Open-Meteo.com, CC BY 4.0.`

Verdict for Open-Meteo: usable, for the same reasons.
