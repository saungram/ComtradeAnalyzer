# Comtrade Analyzer

A free, browser-based viewer and analyzer for COMTRADE fault records (IEEE C37.111 1991, 1999 and 2013).

**Open the app:** https://saungram.github.io/ComtradeAnalyzer/

Nothing to install. Records are read inside your browser and are never uploaded. It works on desktop and on Android and iPhone / iPad, and can be added to the home screen as an app that also works offline (see [Phones and tablets](#16-phones-and-tablets-android-iphone-ipad)). The full guide is also built into the app: press **F1**, or click the **?** on any panel.

![The analyzer with a record open, with ten numbered parts](docs/manual/overview.webp)

---

## User manual

1. [Quick start](#1-quick-start)
2. [Opening records](#2-opening-records)
3. [Header settings](#3-header-settings)
4. [Menu bar and toolbar](#4-menu-bar-and-toolbar)
5. [Charts, cursors and value tables](#5-charts-cursors-and-value-tables)
6. [Groups, math and sequence components](#6-groups-math-and-sequence-components)
7. [Phasor View](#7-phasor-view)
8. [Harmonic View](#8-harmonic-view)
9. [Impedance Analysis (R-X)](#9-impedance-analysis-r-x)
10. [Fault Analysis and Fault Location](#10-fault-analysis-and-fault-location)
11. [Two-ended analysis (L / R tabs)](#11-two-ended-analysis-l--r-tabs)
12. [Transformer Analysis](#12-transformer-analysis)
13. [Digital chart, Signal Timing and Sequence of Events](#13-digital-chart-signal-timing-and-sequence-of-events)
14. [Print, reports and export](#14-print-reports-and-export)
15. [Shortcuts: keyboard, mouse and touch](#15-shortcuts-keyboard-mouse-and-touch)
16. [Phones and tablets (Android, iPhone, iPad)](#16-phones-and-tablets-android-iphone-ipad)
17. [Tips and troubleshooting](#17-tips-and-troubleshooting)

---

### 1. Quick start

The numbers in the picture above:

| | Part | | Part |
|---|---|---|---|
| **1** | Menu bar: every action in words, with its shortcut | **6** | T1, T2 and ΔT: the cursor times |
| **2** | Settings: how values are calculated | **7** | Help guide |
| **3** | Toolbar: the everyday buttons | **8** | Charts with cursors C1 (pink) and C2 (blue); the dashed line is the trigger |
| **4** | Primary / secondary values, and the phase sequence | **9** | Value table: values at C1, at C2 and their difference |
| **5** | Local and remote record | **10** | Fault headsup: what happened, at a glance |

1. Open https://saungram.github.io/ComtradeAnalyzer/.
2. Drop the record's **.cfg and .dat** files together (or a single **.cff**) on the page, or click the drop area to browse.
3. A **fault headsup** card appears at the top right with the fault type, inception time, fault current, relay trip, breaker opening and clearing times.
4. Check the three-phase groups (**Group Signals**). They are found automatically from channel names.
5. Put cursor **C1** before the fault (left click) and **C2** in the fault (right click), then read the value tables and the Phasor View.
6. Open **Fault Analysis** (F2), enter the line parameters, and read the fault type, the distance to fault and the R-X locus against the zones.

**Five-minute practice.** The folder [examples/getting-started](examples/getting-started) has a made-up A-G fault at 40 km on a 100 km, 132 kV line, seen from both ends:

1. Drop `demo_local.cfg` and `demo_local.dat` on the page together. The headsup shows **AG**, a relay trip after 20.7 ms and a successful autoreclose.
2. Type `-30` in T1 and `50` in T2, with <kbd>Enter</kbd> after each. C1 is now before the fault and C2 in it.
3. Press <kbd>F2</kbd> and enter length 100, R1 0.03, X1 0.3, R0 0.1, X0 1.0 (P, primary). The distance reads 38.75 km. The true value is 40 km: the 10 Ω fault resistance gives the small error.
4. Choose **View → Fault Study** to see the phasors, the R-X plot and the fault location.
5. Click **R**, open the `demo_remote` pair, and go back to **L**. The two-ended result in Fault Location reads 40.00 km.

### 2. Opening records

<img src="docs/manual/start.webp" alt="The start page with the drop area" width="640">

- **Formats:** ASCII, BINARY, BINARY32 and FLOAT32 data, multi-rate records, and records timed by timestamps (resampled to an even grid at the highest rate, with cubic interpolation).
- **Saved configuration:** drop a `.json` made with *Save Configuration* together with or after the record to restore groups, math traces, colours, cursors and views.
- **Refresh keeps your work:** a page refresh brings back the same record and view. **Home** closes the record.
- **Recent records:** *File → Recent records* reopens one of the last 8 records with one click.
- **Record information** (Ctrl+I): station, device, COMTRADE version, trigger and start time, duration, sampling, channels, CT/VT ratios and the channel list.

<img src="docs/manual/record-information.webp" alt="The Record Information pop-up" width="460">

#### Station records with several bays (DFDR)

A fault recorder of a whole station writes all its bays into one record. The app finds the bays from the channel names and opens with the Station Overview. A click on a bay shows that bay alone, with every function of a relay record. A record with one bay opens as always.

<img src="docs/manual/station-overview.webp" alt="The Station Overview: a table of all bays, the current and voltage of each bay, and the events" width="760">

- **Station Overview:** what happened at each bay, current before and highest, highest 3I0, direction of the fault current, lowest voltage, trip and breaker times, the currents and voltages of all bays on one time axis, and the events of all bays. The direction takes the CTs as pointing into the bay.
- **Several recorders of one station:** choose or drop the files of all recorders together, or press **Add Record…** in the bay bar. All bays stand in one overview on one time axis. The clocks are compared by the voltages around the start of the disturbance; without a common voltage level the time stamps count and times are marked as approximate.
- **Fast | Slow:** the slow record (RMS values) of a recorder opens together with its fast record. The choice in the bay bar shows the same bay in both, with the cursors at the same instant, and the overview shows the slow curves over their whole length.
- **Voltage or second CT of another recorder:** a bay can use the PT or the tie CT of another recorder of the station, on its own time grid and with the clock correction. A warning shows when the clocks could not be compared.
- **Bay bar:** click a bay to see it. Red dot: a trip or breaker signal of the bay worked, or its current rose far above the load. Orange dot: the bay saw the disturbance. Dashed: no current in the whole record. **Whole Record** shows every channel.
- **Preview:** in a large record a picture of the currents and voltages, marked *Preview*, shows right after the click on a bay, until the charts with the cursors and values are there.
- **Voltage:** a bay without its own PT takes the bus voltage of the same level. **Please Check** stands beside it when more than one would fit; any other PT can be chosen.
- **Merge Two CTs…:** for a bay between two breakers, added or subtracted.
- **Add Bay:** the signals of a second bay on the same page: the other side of a transformer, or the parallel line, whose IN can then be used for the mutual compensation.
- **Station Report** (or F9 in the overview): the overview as an HTML file. F9 on a bay gives the event report of that bay.
- **Save Station Setup / Load Station Setup…:** Channel Maps, recorder names, chosen voltages and CTs and the line data of the bays in one file, for the next records of the station.
- **Export COMTRADE** (File menu) on a bay writes that bay as a record of its own.
- **Channel Map…:** which channel belongs to which bay. Changes are kept for the next records of the same recorder, and can be saved to a file.
- **Open as Normal Record:** the bay in a new browser tab as a record of its own, with the L / R tabs (they are off for a station record).
- **Disturbance or fault:** a bay without a trip or breaker signal of its own, and with a current near the load, gets no fault type.
- **Slow records (RMS values)** are recognised from the signals: the app shows dip, highest current and frequency, and no phasors or fault type.

Practice records: [`examples/station-record`](examples/station-record).

### 3. Header settings

These change how every value in the app is calculated.

| Setting | What it does |
|---|---|
| **P / S** (left of L / R) | Primary or secondary values, using the ratios in the CFG. Impedances follow (Ω pri = Ω sec × VT ratio / CT ratio). |
| **Methodology** | *Relay (Causal)*: window ends at the sample, as a relay sees it. *Centered*: window centred on the sample, so steps line up with the waveform. |
| **AFC Source** | *Fixed (Nominal)* uses the CFG frequency. Choosing a voltage signal tracks the real frequency, so phasors don't rotate at off-nominal frequency. |
| **ROCOF window** | Window (power cycles) for the ROCOF (Hz/s) trace, shown when a frequency is available. The list sits on the ROCOF chart itself. Frequency and ROCOF charts are 300 px tall (a dragged height stays when the window changes) and show only the instantaneous value plus the record's maximum and minimum, without units; the table rows keep their height when the chart is dragged taller (minimum 300 px). In print they share a page of their own. |
| **RMS Win / FFT Win** | 1, 2 or 5 cycles for true RMS and for every phasor (DFT). Longer filters better but responds more slowly. |
| **Ref Angle** | *Abs (0°)*, or a channel: all angles are then measured from that channel at C1, for both cursors. |
| **Phase sequence** (star icons between P / S and L / R) | *ABC* (arrow clockwise, default) or *ACB* (counter-clockwise): sequence components, fault type, RMD and the negative-sequence and two-ended methods follow the system's phase rotation. |

### 4. Menu bar and toolbar

![The toolbar with its buttons numbered 1 to 9 and lettered A to E](docs/manual/toolbar.webp)

| | Button | | Button |
|---|---|---|---|
| **1** | Home (close the record) | **8** | Load configuration |
| **2** | Fault Analysis | **9** | Reset zoom |
| **3** | Views & Visibility | **A** | Primary / secondary |
| **4** | Canvas order | **B** | Phase sequence ABC / ACB |
| **5** | Print to PDF | **C** | Local / remote record, and synchronisation (⇄) |
| **6** | Export COMTRADE | **D** | Cursor times T1 and T2 |
| **7** | Save configuration | **E** | Time between the cursors |

The menu bar holds every toolbar action in words, with the same icons. View → Canvas order… (also a header button) sets the order of the sections: select a section and move it with ▲ / ▼, or drag it (print follows it) (on phones the toolbar icons are hidden and the menu bar is used; the settings open from the settings icon at its right end):

- **File:** open, recent records, record information, save/load configuration, export, print, close.
- **View:** show or hide each section (a section switched off is removed from the page and from printing), presets (*Fault study*, *Timing*, *Show everything*), signals and groups, reset zoom, light/dark theme, fault headsup (F8), events headsup (F4: a panel on the right with the binary signals high at cursor C1 and when each last went high; names stay on one line; docked, the left edge sets the width and the bottom edge the height; dragged off to float, it resizes from any side or corner).
- **Tools:** group signals, transformed / scaled / math traces, sequence components, adjust trigger time, box zoom.
- **Analysis:** Fault Analysis, fault summary, zone characteristics, transformer analysis, remote record and synchronisation.
- **Report:** HTML event report, print, copy the headsup.
- **Help:** user guide, calculations, About.

**T1 / T2 / ΔT** in the top bar show the cursor times in ms with one decimal. Type a time in ms and press Enter to move a cursor there.

<img src="docs/manual/view-menu.webp" alt="The View menu, with ticks beside the sections that are on" width="420">

A tick in the View menu means that the section is on the page and in the print.

**Fault headsup** (F8) and **events headsup** (F4):

<img src="docs/manual/fault-headsup.webp" alt="The fault headsup card" width="360">

![The events headsup at the right of the charts](docs/manual/events-headsup.webp)

### 5. Charts, cursors and value tables

![A current chart with both cursors, the hover values and the value table](docs/manual/cursors.webp)

**Mouse (desktop)**

![Eight mouse actions on a chart](docs/manual/mouse.webp)

- Left click sets **C1**, right click sets **C2**. Drag a cursor line to move it.
- Left-drag draws a zoom box, right-drag pans.
- Drag the time axis right to zoom in and left to zoom out (all charts follow). Drag a value axis to zoom that chart only. Double-click an axis to reset it.
- Hover to read every value at that time; on an instantaneous (A) chart, voltages and currents show Inst and RMS side by side.

**Touch (phone/tablet):** tap moves the cursor chosen with the C1/C2 switch, pinch zooms, swipe sideways pans, swipe up/down scrolls.

**Chart header:** colour, show/hide value table, hide, delete a math trace. Drag the grip (⋮⋮) to reorder charts, and drag a chart's bottom edge to make it taller. The dashed line is the trigger (t = 0). Hover it for the absolute trigger time.

**Value tables** (beside each chart, at C1, at C2 and C1 − C2):

| Column | Meaning |
|---|---|
| Inst | Instantaneous sample value |
| RMS | True RMS over the RMS window (includes harmonics and DC) |
| Fund Mag ∠ Phase Ang | Fundamental phasor (RMS value) and angle against the Ref Angle |
| C1 − C2 | Numbers subtracted for Inst/RMS; phasors subtracted as vectors (the superimposed phasor when C1 is pre-fault and C2 in the fault) |

The **Time Line** is a small chart pinned under the header while you scroll through the analysis sections, so you can move the cursors while watching phasors, harmonics or impedances.

### 6. Groups, math and sequence components

- **Group Signals:** build a three-phase group from three signals in order **A, B, C**. Groups feed sequence components, power, the Phasor/Harmonic/Impedance views and Fault Analysis. A wrong order or polarity gives a wrong fault type. Fix a reversed CT with a scaled trace (× −1).
- **Scaled trace:** signal or group × factor.
- **Transformed trace:** analog → complex (phasor) trace, or back.
- **Math trace:** (A × m∠φ) op (B × m∠φ) with + − × /, Power (S = V·I\*) and 3-phase power. × and / ask for the unit of the result.
- **Sequence components:** adds I0, I1, I2 (or V0, V1, V2) traces of a group. 3I0 = Ia + Ib + Ic is the residual current IN.
- **Edit signals:** rename the record's analog signals, change their units (a prefix scales the values, as in a CFG) and apply a scale factor; the signals themselves change. Signals used by a calculation are locked.
- **Sum CT currents (double breaker):** adds (or subtracts, when the CTs face opposite ways) two 3-phase CT groups phase by phase in primary amperes into a new line-current group (higher CT ratio); the input groups are hidden and Fault Analysis uses the line current. Also a button in Fault Analysis, Line Signals.
- **Parallel line IN from another record** (Fault Analysis, Parallel Line Effect): read a current from another record's CFG/DAT or CFF without opening it, lined up by fault inception, and add it as a new channel.
- **Adjust trigger time:** correct a wrong relay clock (DD/MM/YYYY,HH:mm:ss.ffffff).

<img src="docs/manual/group-signals.webp" alt="The pop-up that creates a three-phase group" width="380">
<img src="docs/manual/math-trace.webp" alt="The math trace pop-up set to power" width="380">

### 7. Phasor View

A phasor diagram for each group, with one circle at C1, one at C2 and one for C1 − C2 (vector difference). Use **Show** to choose the diagrams, the eye icon to hide one, and the handle to resize. Move the cursors to watch the phasors through the fault. In the faulted phase, current grows and lags the voltage by about the line angle while the voltage collapses. 3I0 appears for ground faults, and I2 for all unbalanced faults.

![Phasor circles of the voltage and the current group](docs/manual/phasor.webp)

An A-G fault: before it (C1), during it (C2), and the change that it made (C1 − C2). The phase A voltage drops and the phase A current grows and swings.

### 8. Harmonic View

The harmonic spectrum at C1 for each signal, in % of the fundamental (each bar shows its value on top), with THD. The **Table** button lists the fundamental, DC, THD, I2/I1 and each harmonic (one row per signal, harmonics in columns). The window is 1, 2, 4 or 10 cycles. Use it for inrush (high 2nd harmonic), over-excitation (5th), CT saturation (DC and even harmonics) and arcing faults.

![Harmonic bars of three transformer currents](docs/manual/harmonic.webp)

Transformer inrush: a high 2nd harmonic in all three phases.

**Transform View (αβγ / dq0)** (first version): for each three-phase voltage or current group, the Clarke (α, β, γ) or Park (d, q, 0) components over time, the αβ or dq locus over the zoomed time range with the C1 / C2 points, and their values at C1 and C2. Amplitude-invariant; γ is the zero-sequence part. Park turns with the absolute reference angle, so in steady state d and q are the real and imaginary parts of the positive-sequence phasor (peak). With phase sequence ACB, b and c are swapped. With a signal chosen as Ref Angle, d and q turn with that signal at every instant.

![Clarke components of the fault current with their locus](docs/manual/transform.webp)

### 9. Impedance Analysis (R-X)

Two R-X plots: **Phase-Phase** (AB, BC, CA) and **Phase-Ground** (AG, BG, CG). Each shows the impedance locus over the zoomed time range, with points at C1 and C2, and a table of Z, angle, R and X.

![The phase-ground R-X plot with four zones and the AG locus](docs/manual/impedance.webp)

The AG loop moves into zone 1 during the fault. The boundary of a zone is drawn thick while C1 is inside it.

- **Mouse:** left-drag zooms to a box, right-drag pans, drag an axis to zoom, and double-click or **Fit** sets the standard range: X over 120 % of the largest reactance of the load cut-out edge and zones shown, R along the whole width at the same scale (±100 Ω with no zones). The view never follows the locus or C1 and C2; what lies outside is not shown. R and X always share a scale, so angles are true.
- **R, X, Z and θ at the mouse** are shown at the bottom right corner of the plot under the mouse, with three decimals.
- **Side by side** (two-page button in the section header): shows the two plots next to each other; click again for one below the other.
- **Hand** (hand button on each plot): while it is on, the cursor over that plot is a hand and a left-drag pans the plot. Click it again for the normal cursor.
- **Keys:** after a click on an R-X plot, hold **Ctrl** to pan and **Shift** to lock the aspect ratio while zooming. A click on any other chart switches these keys off.
- **Import RIO** (or drop a `.rio`): draws relay zones from an Omicron RIO test file (LINE, ARC, CIRCLE, MHO, LENS…). Phase-ground zones (FAULTLOOP LN) go on the Phase-Ground plot only and phase-phase zones (LL) on the Phase-Phase plot only. Secondary zones are converted with the RIO's ratios.
- **Zones:** the zone builder makes quadrilateral zones (reach %, R reach PP/PG, angle, tilt, forward/reverse, load encroachment) from the line parameters, and can export them as RIO.
- The impedance method (Traditional k0, Classical kr-kx, Reactance RMD, Separate RF/SARC), k0 and mutual compensation come from Fault Analysis.

![The zone builder with four zones](docs/manual/zone-builder.webp)

### 10. Fault Analysis and Fault Location

Open with the toolbar button or **F2**. It needs a three-phase voltage group and a three-phase current group. Results update live.

<img src="docs/manual/fault-analysis.webp" alt="The Fault Analysis pop-up with its six panels numbered" width="760">

Panels: **1** line signals, **2** fault timing and type, **3** parallel line effect, **4** algorithms, **5** line parameters, **6** source impedance. The results are below them.

1. **Line signals:** choose the line voltage and current groups.
2. **Line parameters** (per km, primary or secondary): length, R1, X1, B1, R0, X0, B0, and R0M/X0M for a parallel line. Export/import them as JSON.
3. **Fault timing:** inception and clearing are found automatically. *Fault at* and *Pre-fault at* can be Auto, C1 or C2.
4. **Fault type:** detected automatically from the superimposed currents (I0/I2 sector). Choose it by hand if needed.
5. **Parallel line effect:** switch on mutual compensation with the parallel line IN channel. It is used only while |IN|/|INp| ≥ the set ratio (default 80 %), so faults on the parallel line don't over-reach.
6. **Algorithms:** impedance method (k0, kr-kx, RMD, SARC) and location method (Reactance, Impedance, Takagi, Modified Takagi, Negative-sequence Takagi, Long-line reactance/Takagi for lines over about 150 km, Eriksson with the source impedances of both ends).
7. **Source impedance** (for Eriksson and the power swing check): left empty, this end is measured from the record and the far end comes from the record in the other tab.

**Results:** fault type, distance (km and %), distance range (p10–p90), loop impedance, inception/clearing/duration, and a per-loop table with an Rf estimate. These depend only on the Location algorithms; the impedance method changes only the impedance shown on its own line and in the R-X diagram.

**Fault Location section** (on the page, printed with the report): distance-versus-time chart (a flat line means a trustworthy result), line parameter and residual compensation tables, pre-fault and fault phasor tables, and **C1/C2** buttons to tie the pre-fault/fault times to the cursors.

![The Fault Location section with a level distance line](docs/manual/fault-location.webp)

**Fault Checks section** (View → Fault Checks): one line per check, opened for its settings, tables and charts.

| Check | What it tells |
| --- | --- |
| Record quality | Dead or swapped phases, reversed polarity, VT / CT circuit supervision, clipping, offset |
| Fault timeline | Stages of an evolving fault |
| Fault signature | Sequence components of each stage against its fault type |
| Source impedance and SIR | Zs behind the relay, fault level, line length class |
| Distance relay operation | Zone entry, expected and actual trip time; delays from the RIO file or the zone builder; relay zone signals |
| Fault direction | Sequence impedance and conventional torque elements (with phasor plots) against the relay |
| Superimposed (delta) waveforms | Δv and Δi of the fault alone |
| Peak current, DC offset and X/R | First peak, time constant, breaker rating |
| Healthy-phase overvoltage | Rise of the healthy phases, effective earthing |
| Power swing and out-of-step | Swing or fault by blinders and V / I coherency, pole slips, trips on a swing |
| CT saturation | Saturated parts and the rebuilt true current |

Test records for the checks, their generator and the expected results are in `examples/fault-checks`.

![The Fault Checks list with the distance relay check open](docs/manual/fault-checks.webp)

### 11. Two-ended analysis (L / R tabs)

1. Open the local record in tab **L**.
2. Click **R** and open the remote record of the same line.
3. Synchronise with **⇄**. Green = automatic, amber = manual.
   - *Automatic* takes the first of these that can be trusted: GPS time stamps (both time quality codes good), the phasors over the line, the fault inception. Time stamps without a quality code are used when one of the other two confirms them.
   - *Phasors over the line* needs the line length, R1 and X1. It works without GPS and with any trigger times: the voltage of one end, carried over the line, must have the angle measured at the other end.
   - *CFG trigger timestamps*, *Fault inception* and *Manual offset* (ms) can also be chosen. The pop-up shows the offset of each way side by side.
   - Test pairs with known offsets, and the results, are in [examples/synchronisation](examples/synchronisation).
4. Fault Analysis then adds two-ended results: synchronised positive/negative sequence, unsynchronised (Novosel/Girgis), negative and zero sequence, and fault loop with both-end I2. **Best** (★) picks the steadiest result that agrees with the others.

Each tab keeps its own signals and settings. Cursors, zoom, line parameters and the method choice are shared.

![The Fault Location section with a two-ended result](docs/manual/two-ended.webp)

The practice records: 38.75 km from one end, 40.00 km with both. The true distance is 40 km.

**Travelling Wave (Bewley lattice)** sits after the Fault Location, for records sampled at 20 kHz or more. The waves measured at the local bus, the Bewley lattice and the waves measured at the remote bus share one time axis, so a wave in a record and its arrival on the lattice are on the same line. Four cards give the *double-ended* distance, d = (L + v (tL − tR)) / 2, only when both records are on absolute (GPS) time; the *single-ended* distance from each bus, v Δt / 2 (fault reflection) or L − v Δt / 2 (far-bus reflection); and a *reference* (the impedance result, or a known location you type in, which also shows each method's error). All distances are from the local bus. Signal, mode, extraction, sensitivity, wave speed and time window can be set; left empty, the speed comes from X1 and B1.

![The Bewley lattice between the waves of both ends](docs/manual/travelling-wave.webp)

### 12. Transformer Analysis

Set **Record type → Transformer** at the top of Fault Analysis (it is guessed when the record opens). The Fault Location section is replaced by a **Transformer Analysis** section:

- **Harmonic trend:** 2nd, 5th harmonic and DC offset of each phase over the whole record, with the level lines.
- **Inrush:** 2nd harmonic above its level (default 15 %) for 3 cycles, with energisation or no voltage dip.
- **Over-excitation:** 5th harmonic above its level (default 30 %) for 5 cycles.
- **Fault and possible CT saturation:** distortion (harmonics 2–7) above its level (default 20 %) after inception. This check also runs for line records.
- **C1 here** puts C1 at a verdict and opens the Harmonic View. Differential and restraint values are not recalculated, because they come with the relay record.

![The transformer analysis section with an inrush verdict](docs/manual/transformer.webp)

Test records with known answers (inrush, sympathetic inrush, over-excitation, faults, CT saturation) are in `examples/transformer`.

### 13. Digital chart, Signal Timing and Sequence of Events

- **Digital Event Chart:** all status channels against the same time axis. Click a signal to select it. Filters: **A** active only, **I** inactive only, **Δ** changing only.
- **Signal Timing:** each change per signal (ms from trigger) with Δt between changes, useful for trip time, breaker time and reclose dead time.
- **Sequence of Events:** all changes in time order with absolute time and time to trigger. Click a row to select the signal. **Export** to Excel (XLSX).
- The **fault headsup** also gives relay trip, CB opening, fault clearing and autoreclose (dead time, successful/unsuccessful) from the digital signals.

![The digital chart with relay and breaker signals](docs/manual/digital.webp)

![The Signal Timing table](docs/manual/signal-timing.webp)

![The Sequence of Events table](docs/manual/sequence-of-events.webp)

### 14. Print, reports and export

- **Print to PDF** (Ctrl+P): choose the parts (analog, digital, Signal Timing, SOE, and each analysis section that the record has) and use the browser's *Save as PDF*. A summary page of the record and settings is added.
- **Event report** (F9): a single HTML file with record information, headsup, fault analysis, chart pictures and SOE.
- **Export COMTRADE:** write a new record (1991, 1999, 2013 CFG+DAT, or 2013 CFF; ASCII or BINARY) with the chosen channels, including math traces.
- **Save configuration** (Ctrl+S): groups, math traces, colours and views as JSON, to reuse on this or a similar record.

<img src="docs/manual/print.webp" alt="The print pop-up with a tick for each part" width="380">
<img src="docs/manual/export.webp" alt="The export pop-up" width="380">

<img src="docs/manual/event-report.webp" alt="The first page of an event report" width="640">

### 15. Shortcuts: keyboard, mouse and touch

| Keys | Action |
|---|---|
| <kbd>Ctrl</kbd>+<kbd>O</kbd> | Open a record or a saved configuration |
| <kbd>Ctrl</kbd>+<kbd>S</kbd> | Save configuration |
| <kbd>Ctrl</kbd>+<kbd>P</kbd> | Print to PDF |
| <kbd>Ctrl</kbd>+<kbd>I</kbd> | Record information |
| <kbd>F1</kbd> | Help guide |
| <kbd>F2</kbd> | Fault Analysis |
| <kbd>Shift</kbd>+<kbd>F2</kbd> | Show or hide the Fault Checks section |
| <kbd>F4</kbd> | Events headsup |
| <kbd>F8</kbd> | Fault headsup |
| <kbd>F9</kbd> | Event report |
| <kbd>←</kbd> <kbd>→</kbd> | Move the cursor you used last by one sample |
| <kbd>Enter</kbd> in T1 or T2 | Move the cursor to the time you typed (<kbd>Esc</kbd> puts the old time back) |
| <kbd>Esc</kbd> | Close the top pop-up or menu, or cancel box zoom |
| Hold <kbd>Ctrl</kbd> | Pan the R-X plots (after a click on one) |
| Hold <kbd>Shift</kbd> | Lock the aspect ratio of the R-X plots (after a click on one) |
| <kbd>↑</kbd> <kbd>↓</kbd> in Canvas Order | Move the selected section |
| <kbd>↑</kbd> <kbd>↓</kbd> in Manual Offset (L / R synchronisation) | Change the offset by 0.1 ms, or by 1 ms with <kbd>Shift</kbd> |

On a Mac, use <kbd>Cmd</kbd> for <kbd>Ctrl</kbd> with O, S, P and I. On many laptops the F keys need <kbd>Fn</kbd> as well. The F keys do nothing while you type in a box: click a chart first.

| Mouse on a chart | Action | Touch | Action |
|---|---|---|---|
| Left click | Set C1 | Tap | Move the cursor chosen with C1 / C2 |
| Right click | Set C2 | Pinch | Zoom |
| Drag a cursor line | Move that cursor | Swipe sideways | Pan |
| Left-drag | Zoom to a box | Swipe up / down | Scroll the page |
| Right-drag | Pan | Drag the grey grip | Change the chart height |
| Drag an axis | Zoom that axis | Swipe on an open menu | Next menu |
| Double-click an axis | Reset it | | |
| Hover | Read every value | | |

### 16. Phones and tablets (Android, iPhone, iPad)

![Three phone screens: the fault headsup, the charts and the View menu](docs/manual/phone.webp)

- **Install as an app:** *Help → Install as app*. On Android (Chrome, Edge, Samsung Internet) the browser asks to install straight away, or use the browser menu **⋮ → Install app** / *Add to Home screen*. On iPhone / iPad open the page in **Safari**, tap **Share → Add to Home Screen**. The app opens full screen from its own icon.
- **Back button:** while a record is open, the phone's Back closes a menu or pop-up, or asks to go Home, instead of leaving the app.
- **Offline:** the chart and Excel libraries come with the app itself (folder `lib/`, no outside service needed). After the page has been opened once with a connection, the app and its libraries are kept on the device, so it opens and reads records without signal. With a connection the newest version loads automatically.
- **Opening a record:** tap the drop area (or *File → Open*) and pick the **.cfg and .dat together**. iPhone: *Browse*, then *Select* (top right) and tick both. Android: long-press the first file, then tap the second. A single **.cff** is enough on its own. All file types are listed so the phone never greys out COMTRADE files. Files the phone saved as **.txt** (e.g. `rec.cfg.txt`, `rec.txt`) or without an extension can be picked too: the app reads their contents to tell the CFG from the DAT. A record that arrives as a **.zip** must be unzipped first (iPhone *Files* app: tap the zip; Android *Files by Google*: *Extract*).
- **Touch:** tap moves the cursor chosen with the C1/C2 switch in the bottom bar, pinch zooms, swipe sideways pans, swipe up/down scrolls. Value tables fold under each chart (table button). Drag the grey grip at the bottom right of a chart up or down to change its height.
- **Saved files** (configuration, export, event report) go to Downloads (*Files → Downloads* on iPhone).

### 17. Tips and troubleshooting

**Quicker work**

- **Presets:** *View → Fault Study* or *Timing* switches on the right sections in one click. The print follows the View menu.
- **Enter line data once:** export the line parameters from Fault Analysis as JSON and import them for the next record of that line.
- **Same relay, same layout:** save the configuration (<kbd>Ctrl</kbd>+<kbd>S</kbd>), then drop the JSON together with the next record.
- **Share the result:** *Copy* on the headsup gives plain text for a mail, and <kbd>F9</kbd> gives a full report in one file.
- **Many binary signals?** Use **Δ** on the Digital Event Chart to list only those that change, and pin the important ones in the events headsup.

**More accurate values**

- **C2 at least one cycle into the fault:** with the Relay method and a 1-cycle window, an earlier value still holds pre-fault samples.
- **C1 before the fault, C2 in it:** the C1 − C2 column is then the change that the fault made.
- **Easier angles:** choose the phase A voltage as Ref Angle.
- **Noisy record:** try an FFT window of 2 cycles, when the fault lasts long enough.
- **Phasors turn slowly?** The frequency is off nominal: choose a voltage as AFC Source.
- **Trust a flat line:** the distance is good where the distance-versus-time chart is level. If it slopes, move the fault time.
- **Both ends are better than one:** with a remote record, fault resistance and load hardly affect the two-ended result.
- **Check the record first:** *Fault Checks → Record Quality* finds swapped phases, reversed CTs and clipped channels.

**If something looks wrong**

| What you see | What to do |
|---|---|
| Wrong fault type or odd sequence values | Check the phase order (A, B, C) and CT polarity in the groups, and the phase sequence (ABC / ACB) |
| Values too large or too small | Check P / S, and the ratios in Record Information (<kbd>Ctrl</kbd>+<kbd>I</kbd>) |
| No distance | Enter the line parameters in Fault Analysis (<kbd>F2</kbd>) |
| Phase-ground impedance too high | R0 and X0 are missing, so there is no residual compensation |
| A section is missing | Switch it on in the **View** menu. Travelling Wave needs 20 kHz sampling or more |
| A chart is missing | *View → Signals and Groups* |
| The files are not accepted | Open the CFG and the DAT together, unzipped |
| Start over | **Home** closes the record |

A recent Chrome or Edge is recommended. There, the save dialog opens in the record's folder.

---

## Version history

See [CHANGELOG.md](CHANGELOG.md). Each version is tagged (`v1.1.0` … `v1.38.0`).

## Credits

- **Author:** Rajnarayan Karmaker
- **Contributors:** Muhammad Nahid Hasan, Muhazzab Al-Amin
