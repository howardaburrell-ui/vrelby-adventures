# Vrelby Days Off

(Started as Vrelby PA Day.) Ready plans for days without school: PA days and holidays, March Break, summer weeks and rainy weekends. For Toronto parents of children 3 to 12. English and Canadian French.

- `places.js`: the places, the plans and the dates. This is the file to keep up to date.
- `app.js`: the app. `index.html`: the page and its styles. `lang.js` and `vrelby-a11y.js`: the language and text-size bar.
- `middleware.js`: the tester lock, shared by every Vrelby app. Keep it identical to the copies in Vrelby-LTD. Delete it at launch.
- No build step, keys, accounts, tracking or server. Choices stay on the visitor's device.
- Links can open a section directly: `#off`, `#march`, `#summer`, `#weekend`.

## The rule for places
A place goes in only when an official page (its own, or the City of Toronto's) confirms it is open. When you re-check them, change `CHECKED` in `places.js`. After 45 days the app tells visitors how old the check is.

If a holiday isn't confirmed by an official page, the place is treated as closed that day. If this year's season dates aren't posted, give the place a `tbc` line; the app shows it with the plan.

If a place closes, a plan someone already picked there is removed and the app tells them to pick another.

## When to re-check
- **Before each day off:** the closure notices for that day's places.
- **Early March 2027:** ROM, Art Gallery and Science Centre may open on Monday, March 15 (treated as closed until their pages say so). Hours for the other places during March Break.
- **Spring 2027:** the High Park animal display, closed for construction since October 13, 2026. Put it back once the City says it's open.
- **May and June 2027:** the 2027 dates for splash pads, outdoor pools, lifeguards, island ferries and Centreville. Then remove the `tbc` lines. Museum summer hours.
- **When the boards post 2027-28 dates:** add the new days. Until then, everything stops at Labour Day (September 6, 2027).

## Still to confirm before adding
- Ripley's Aquarium: opening hours for each day off, current ticket prices
- Little Canada: hours and prices from its own site; whether it opens on holiday Mondays
- The Village at Black Creek: 2027 opening dates and regular hours
- Toronto Botanical Garden and Edwards Gardens: opening hours
- City community centres: free swim and skate times on days off

## The old app
The earlier outing planner (date night, parties, teens, and more) is kept on the branch `archive/adventures-planner`.
