# Task: collect public feedback about schools from one group of sites

Work only in the current directory. `schools.json` lists the schools (id, name, suburb, years). The group of sites to cover is given at the end.
Use your web search and page-reading tools. Write `result.json` and nothing else.

## Access rules
- Read only what is openly reachable. No login, no cookies, no fake user agent, no proxies or mirror sites, no CAPTCHA solving, no paywall workaround.
- If a site refuses or needs a login, record that in `access` and move on. An honest "could not read" is a good result. Never invent a post, URL, date or quote.
- Do not put any personal details about the user of this computer in a query.

## What counts
- First-hand or clearly informed comments about one named school in the list, from 2021 or later. Check that it is the Auckland school, not a namesake.
- Open the page and read it. A search snippet alone counts only if it shows the comment itself; then set `"via":"snippet"`.
- Skip advertising, estate agents, tutoring companies, school marketing, news about crime, and anything about an identifiable person (teacher or pupil).
- One record per commenter per school. Several themes in one comment go in one record.

## Themes (use only these keys)
teaching, academics, support (help for struggling or special-needs pupils), activities (sport, arts, music), pastoral (care, belonging),
bullying, behaviour (discipline, vaping), communication, leadership, facilities, fees, pressure, diversity

Each theme gets `1` (positive) or `-1` (negative). For `bullying`, `-1` = reports bullying or poor handling, `1` = says it is handled well or absent.

## Output
{ "retrieved":"YYYY-MM-DD",
  "access":[{"site":"reddit.com","status":"read|partly|blocked|nothing found","note":"..."}],
  "records":[{"schoolId":28,"site":"reddit.com","url":"https://...","date":"2024-05","role":"student|parent|former|staff|unknown","via":"page|snippet",
              "sentiment":1,"themes":{"academics":1,"pressure":-1},"summary":"own words, at most 20 words, no quote, no names"}] }
`sentiment`: 1 positive, 0 mixed, -1 negative. `date` to the month, or the year if that is all there is.

Search each large secondary and intermediate school by name, then the primary schools by suburb group. Stop after about 12 minutes.
Before finishing, re-open five random records and confirm each says what you recorded; drop any that do not. Validate that the JSON parses.
Final message: number of records per site and per school, and what could not be read.

