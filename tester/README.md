# Comtrade Analyzer tester

Runs the app in a real Chrome or Edge window and uses it like a person: it opens records, moves the mouse, types, presses every button and every shortcut, and takes a picture of each screen. It compares the numbers on the page with its own calculation and with the known answers in `examples/`, looks at each screen for things that are wrong to the eye, and writes a report. It never changes the app.

## Run it on Windows

Double-click **`Run-Tester.bat`**. It needs Chrome or Edge. If Node.js is not installed, it downloads a private copy into this folder the first time.

- `Run-Tester.bat` tests the copy of the app in the folder above, in a window you can watch. An orange dot shows the mouse of the tester.
- `Run-Tester-When-Idle.bat` waits until nobody has used the PC for 10 minutes, and pauses when somebody comes back. The PC must stay on and awake.

On other systems, or by hand: `npm install`, then `node run.js`. `node run.js --help` lists the options: `--quick`, `--only mouse`, `--headless`, `--url https://saungram.github.io/ComtradeAnalyzer/`, and more.

## The report

Each run makes a folder in `results/` with `report.html` (problems, screens and all checks), `issues.md` (the problems as text), `results.json` and the pictures. A run is compared with the one before it, so a new version shows at once what stopped working.

- **New problem**: a check failed.
- **Known problem**: it failed as listed in `known-issues.json`. Remove the entry when the bug is fixed.
- **Broken** or **doubtful** on the screens: found by looking at the page (broken values, empty charts, cut or overlapping text, covered buttons, weak contrast). A person should judge the doubtful ones.

## What is tested

| File | Part |
| --- | --- |
| `tests/01-open.js` | Opening, file kinds, wrong files, refresh, recent records, memory |
| `tests/02-values.js` | Value tables, harmonics, sequence components, math, against an own calculation |
| `tests/03-mouse.js` | Cursors, zoom, pan, axes, hover, resizing, reordering, R-X plots, events |
| `tests/04-keyboard.js` | Shortcuts, arrow keys, typed times, Tab and Esc in pop-ups |
| `tests/05-analysis.js` | Fault type and distance, Fault Checks, zones, transformer |
| `tests/06-two-ends.js` | Synchronisation, two-ended location, travelling wave |
| `tests/07-output.js` | Export, configuration, report, Excel, print |
| `tests/08-buttons.js` | Every section in both themes and three window sizes, every button and menu entry, random use |

## What it cannot see

The file, save and print windows of Windows itself are outside the browser page: the tester goes round them. Phones are not covered. A good result means that these checks passed, not that there are no bugs.

## A new test

Add an object `{ id, area, title, run(t) }` to a file in `tests/`. `t.user()` opens the app, `t.check`, `t.is` and `t.near` record a result, `t.shot(u, 'name')` takes and judges a picture. Use made-up records only: this repository is public.
