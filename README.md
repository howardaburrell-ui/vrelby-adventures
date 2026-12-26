# Vrelby PA Day

Three ready plans for a day off school. For Toronto parents of children 3 to 12. English and Canadian French.

- `places.js`: the places, the plans and the school dates. This is the file to keep up to date.
- `app.js`: the app. `index.html`: the page and its styles. `lang.js` and `vrelby-a11y.js`: the language and text-size bar.
- No build step, keys, accounts, tracking or server. Choices stay on the visitor's device.

## The rule for places
A place goes in only when an official page (its own, or the City of Toronto's) confirms it is open. When you re-check them, change `CHECKED` in `places.js`. After 45 days the app tells visitors how old the check is.

If a holiday isn't confirmed by an official page, the place is treated as closed that day.

## Still to confirm before adding
- Ripley's Aquarium: opening hours for each day off, current ticket prices
- Little Canada: hours and prices from its own site; whether it opens on holiday Mondays
- Spadina Museum, Mackenzie House, Gibson House: current hours from the City's pages
- City community centres: free swim and skate times on days off

## Re-check before March Break 2027
ROM, Art Gallery and Science Centre may open on Monday, March 15. The app treats them as closed until their pages say so.

## The old app
The earlier outing planner (date night, parties, teens, and more) is kept on the branch `archive/adventures-planner`.
