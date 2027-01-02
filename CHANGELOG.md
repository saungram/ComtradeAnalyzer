# Changelog

All notable changes to Comtrade Analyzer. Versions follow `MAJOR.MINOR.PATCH`: a new minor number for new features, a new patch number for fixes only.

## [1.74.0] - 2027-01-02

### Added
- **Wave shape recognition for the inrush** (sheet Transformer Features 3.3), beside the 2nd harmonic: in an inrush the current rests near zero for at least a sixth of every cycle, and its pulses have one sign. An inrush with less 2nd harmonic than the level is now found from its wave shape, when the voltage stays. A fault with both half waves and no such gaps, often behind a saturated CT, is no longer taken for an inrush because of its 2nd harmonic. The verdict says when the wave shape fits.
- **Inrush and Harmonic Blocking** shows for each phase the shortest gap, the smaller against the larger half wave and the result of the wave shape, and a chart of the first cycles with the gaps marked.
- New record `inrush_low_2nd_harmonic` in `examples/transformer`.

### Changed
- **Harmonic View**: the values on top of the bars are off by default; the % button turns them on for a chart (sheet SN 28.11).
- **Help guide and README**: a new page *Inrush Recognition* with the rules, pictures of the wave shapes, the columns of the check, records to try and the limits. More detail for the Harmonic View, the Time Line, the results of Distance Relay Operation and the troubleshooting table.
- **Help guide, deeper explanations in every topic on signals, analysis and checks**: how each value is calculated, with equations, worked examples, limits and tables for reading a result. 28 new pictures explain the principles, such as the fault loop, sequence components, fault timing, two-ended location, the differential characteristic and CT saturation. New pages *Line Checks: How They Work*, *Transformer Checks: How They Work* and *References* with the standards and papers; *Calculations Reference* now covers all calculations. On a phone, a wide equation scrolls sideways.

### Fixed
- **Time Line on phones**: it was pinned under the menu bar, which covered its title and its hide button. It is now pinned below the menu bar (sheet SN 5.5).
- **Results in print**: the last column with the result, such as "left before its time", stays on one line in the tables of all Fault Checks, so the rows keep their height (sheet R1.15).
- Print Layout: choosing another View size while the pages are still being laid out no longer gives a script error.

## [1.73.6] - 2027-01-01

### Changed
- **User manual, full revision** (Help guide and README, no change to the app itself): every menu, button and setting of the app was listed and compared with the manual.
  - New: the parts of the chart header, the settings and default values of all Fault Checks for lines and transformers, zone delays and default zones, the theme sets, and the remaining options of Print Layout, Export and Travelling Wave.
  - Corrected: the Harmonic View shows C1, C2 or both, not only C1.
  - Six new pictures: all menus, chart header, Edit Signals, light theme, Fault Direction, and Peak Current.
- **Hidden signals** are not offered in the voltage, current and neutral current lists of Fault Analysis. The signals selected in those lists, by hand or automatically, cannot be hidden in the chart view; choose another one there first (sheet SN 29.31).

### Fixed
- **Refresh with the app open in two browser tabs**: a duplicated tab shared its storage with the first one, so a record opened in one replaced the record, line data and zones of the other at its next refresh. Each tab now has its own. The record of a tab that stays open is also no longer cleared after 12 hours by another tab (C83).
- **View menu on phones**: the canvases ticked in the menu are now switched when the menu closes, so the page is no longer rebuilt and scrolled under the open menu, where an iPhone showed the menu empty. The page does not move under an open menu. The ticks change at once. Transform View and Transformer Analysis no longer make the page, and the menu with it, wider than the phone (C84).
- Fault Signature: the results are shown in full on narrow windows and phones; they were cut to dots. All rows of a table have the same height, a long text is a little smaller instead of taking a second line, and the columns of the sequence currents and voltages fit their values, on the screen and in print (sheet D7.5).
- The T1, T2 and ΔT boxes keep one size and place, however many digits the times have and whatever font the device uses (C80).

## [1.73.5] - 2027-01-01

### Fixed
- **Fault headsup of a transformer record with an earth fault close to a neutral**: the title said "no fault or inrush found" while the line Fault Place below it named the internal earth fault. It is now shown as a fault, with its inception, relay trip and clearing times. The copied summary and the event report follow.

## [1.73.4] - 2027-01-01

### Changed
- **User manual, weekly review** (Help guide and README, no change to the app itself): the default Canvas Order with all its sections, the place of the Travelling Wave section, the decimals of the cursor times, the sections of the Fault Study preset, the menu lists, and how the View menu and the ticks of the print pop-up belong together. New are the Ctrl+Z key of Print Layout, tips for shorter prints, wrong clocks and transformer records, and two lines in the troubleshooting table.
- Four manual pictures taken again: start page, View menu, Events headsup and phone.

## [1.73.3] - 2026-12-31

### Fixed
- **Transformer Analysis, side without fault current**: with that side chosen, the section said "Load switched off ..., no fault current" although the load was lost by the fault on another side. It now has the same line as Fault Analysis and the report: "No fault current on this side ...".
- Transformer Analysis: choosing a group without current no longer keeps the chart and table of the group before it.

## [1.73.2] - 2026-12-31

### Fixed
- **Short inrush**: an inrush that dies out within 1 to 3 cycles is no longer called a fault, also on top of a load. It needs the voltages. New record `inrush_short` in `examples/transformer`.
- L / R synchronisation without line data: a wrong GPS clock with good quality codes is corrected from 1.5 ms (was 2.5 ms) when the fault begins sharply at both ends (C53), and a fault of some hundred ohms close to one end is found within one sample at both ends (C56: 600 ohm, was 1 ms off).
- The note of the synchronisation says how closely the fault inception confirms the time stamps, because a smaller clock error cannot be told from the travel time without line data (C72).
- **Save Configuration keeps the cursors and views**: C1 and C2, zoom, open sections, their order and sizes, and the calculation settings of the header come back when it is loaded. Cursors and zoom outside the record are not used, and line parameters and zones stay as they are. Files saved before this version load as before (C83).
- Canvas Order: the up and down arrow keys move a section chosen with a mouse click (C85).
- Light theme: the theme button shows one icon, not the sun and the moon together (C86).
- A group renamed on its chart gets the new name at once in Phasor View, Harmonic View, Transform View and the Time Line list; it took a page refresh (sheet SN 27.10 and 28.10).

## [1.73.1] - 2026-12-31

### Changed
- **Ticks of the print pop-up count for the print only**: unticking or ticking a part no longer switches it off or on on the page and in the View menu. A section that is off in the View menu can be ticked; it is shown for the print and taken off again after it. **Back** from Print Layout keeps the ticks (sheet SN 25.5i).
- **Digital Event Chart, Signal Timing and Sequence of Events share a page** when they fit. One that does not fit in the rest of the page starts a new one (sheet SN 25.5g).

### Fixed
- The Digital Event Chart is printed with its title (sheet SN 25.5f).
- The page margins stay white when "Background graphics" is on in the browser's print dialog; they were printed black.
- Print Layout: unticking the Digital Event Chart, Signal Timing or Sequence of Events under Parts of the Report now leaves them out; they stayed in the report.

## [1.73.0] - 2026-12-31

### Added
- **Print Layout**: after the print pop-up the report is shown as the pages it will have. Charts can be made higher or lower with a handle or a slider (in mm), set to half or full page width, started on a new page, shrunk to fit or made to fill the page, and single charts or checks can be left out. Quick layouts: Standard, Two per Page, Side by Side; A4 or Letter, landscape or portrait. The last layout is remembered, and Undo takes a step back.

### Changed
- The button of the print pop-up is now "Next: Page Layout"; the browser's print dialog opens from there. Printing from the browser's own menu gives the standard pages as before.

### Fixed
- A harmonic table too wide for the paper is divided in two parts below each other on the same page, so no column is cut.
- The heading of a section goes to the next page together with its first part.
- Contents with long names on two lines keep to their page.

## [1.72.0] - 2026-12-30

### Added
- **Relay characteristics of 87T and 87N / 64REF** (RKS, Transformer Features SN 3): one entry for each relay (Siemens 7UT8, GE T60, SEL-487E, SEL-787, SEL-387 / SEL-587, MiCOM P652, Hitachi RET670) with the shape of its own characteristic. Choosing a relay fills in its default settings under the names the relay uses.
- **The printed report is a document** (RKS, SN 13.3): a contents page with page numbers, the record and the page number on every page, headings kept with what follows, and tables not cut. Firefox writes PDF bookmarks by itself; for Chrome and Edge the print pop-up has **Add Bookmarks to the Saved PDF…**.
- `examples/transformer`: nine fault, inrush and switching records with the whole row of relay and breaker events (RKS, SN 3).
- Dots for the cursors C1 and C2 on the ID over IR chart and on the curves of the Transformer Analysis (RKS, SN 3 and SN 4).
- Fault Signature: a two-phase fault fits when both faulted phase voltages dip clearly, and a note names a probable arc when they dip by different amounts (C59).
- A note when the time stamps of a record have a pause, and when a long record with a short fast part is shown at a lower rate.

### Changed
- ID over time and ID over IR are side by side, narrower and higher, on the page and in print. "ID and IR" is gone from the names of the two checks (RKS).
- Axis names, numbers and legends are black in every printed chart, and Transformer Analysis fits on one page (RKS, SN 6).
- The tables of all stages in Fault Signature have the same column widths (RKS, SN 12 D7).
- The button "C1 Here" is removed from the Transformer Analysis (RKS, SN 4).
- Cursor times have two decimals when the samples are closer than 1 ms (C80).

### Fixed
Synchronisation of L and R:
- GPS stamps marked good but wrong are no longer believed when the phasors or the wave shapes say otherwise (C53). Small clock errors are found (C63), and the notes name the way used and only differences that matter (C67, C72).
- Remote record that starts during the fault (C54), wrong line data (C55), a far-end fault through a high resistance (C56), a line without load (C49), CTs reversed at both ends (C50).

Fault timing and Fault Checks:
- The end of a fault is found from its zero and negative sequence, so load that comes back after the fault does not lengthen it, and load flowing in does not cut it short (C32, C52).
- A record that starts during the fault, a line that is switched off, and a fault without voltage before it get their own answer in place of a wrong one (C33, C43, C61). Shares close to a limit give "Check" (C62), and very small voltages are not judged (C60).
- Distance Relay Operation: the first trip is taken, not the one of a later fault (C68); a trip of another protection is named as such (C46, C70); an assumed zone delay is said in the result (C40); a reclosing onto the fault is "unsuccessful" (C73).
- Superimposed (Delta) waveforms with a cycle that is not a whole number of samples (C69). Frequency before the fault more than 2.8 Hz from nominal (C65).

Transformer Analysis:
- A saturated fault with a small voltage dip was called an inrush, and an inrush with a voltage dip a fault (C51, C57, C58). A fault that starts during an inrush has its own time (C77).
- A saturated CT gave "Over-Excitation" as well (C78). A load switched off was called a fault (C79). Harmonics at 60 Hz with 1000 samples per second (C71).
- A pickup of 87T was taken for its trip in the 87T check and in Transformer Protection Operation.

Files, memory and small points:
- Zones, the R-X lock, the C1 / C2 switches of the R-X plots and the folded sections come back after a refresh, a tab change and with a saved configuration (C47).
- Records timed by their stamps: no wild values across a pause (C48), no overshoot at a step (C66), and stamps in µs or ns are told apart (C74). A short fast part no longer stretches a long record to millions of points (C76).
- Every opening of a record left its charts in the memory (C64).
- The question about different file names also comes for a DAT with a .txt name (C75).
- The copied summary separates the verdicts (C82); the Help text of Fault Signature is corrected (C81).

## [1.71.1] - 2026-12-30

### Changed
- Transformer Channels: a clock number found from the voltages is shown as "1 (auto)" until a number is chosen, and the Channel Check says that it was found from the voltages and asks for the nameplate clock. Only a number chosen by hand gets a tick or a warning against the voltages.

## [1.71.0] - 2026-12-30

### Added
- **Transformer Channels** (RKS): in Fault Analysis, one line for each side of the transformer with its voltage and current group, winding (Delta, Wye, Zigzag), clock number, neutral (grounded or ungrounded), neutral current with **Invert**, rated kV and MVA, and the neutral current of the common winding of an auto transformer. The lists show the group names of the charts. Three sides by default, up to six. Side-1 is the reference, its clock is always 0. The clock list has even numbers for the same winding as Side-1 and odd numbers for a different one. The app chooses groups, windings and neutral currents from the record; what the record does not tell stays open.
- **Internal and External Fault Inspector** (RKS): from the change of the currents on all sides, whether the fault was inside the transformer or outside it, on which side, and whether a CT was saturated. It is shown in the headsup, the Transformer Analysis, the event report and the Fault Checks. It inspects the record and does not copy the relay's differential element. An earth fault close to a neutral is found from the neutral current. When a clock number set by hand does not fit the voltages or the load before the event, it says so and gives no verdict.
- **ID and IR of 87T and of 87N / 64REF** (RKS): two new Fault Checks draw the differential and the restraint current over time, and ID over IR with the characteristic. 87T has four algorithms (largest side, sum of the sides, half the sum, largest side and phase), 87N / 64REF five (Siemens, MiCOM, GE, Hitachi, SEL), with pickup, slopes, high set and harmonic block to be set by the user. A table compares the algorithms, and the result is compared with the recorded relay signal.
- **Theme colours** (SN 44.7): View, Theme Colours: ready sets, or a colour from a palette for each area, kept apart for the dark and the light theme, with a warning when text would be hard to read.
- **Fault Checks for transformer records** (RKS): Internal or External Fault, Transformer Protection Operation, Inrush and Harmonic Blocking, Over-Excitation (V/f), Through-Fault Stress, Earth Fault Current and Neutral, and Ratio, Clock and CT Direction. The checks of a line (distance, direction, source impedance, fault signature, power swing) are not shown for a transformer; the common ones stay, for the side chosen.
- **Channel Check**: the load before the event against the ratings and clock numbers (voltage level, phase order, phase shift, current ratio). A misfit is also shown in the headsup.
- **Transformer records are recognised in more cases**: winding numbers and bay names, equal power at two voltage levels, and the current ratio and 30° type shift of a transformer. The headsup says what the record type was found from and has a button to change it. Transformer signals among the digital names and an inrush current only offer the change.
- `examples/transformer`: 27 records with two or three sides and known answers, 13 of them for the inspector and 8 with neutral currents. All fault, inrush and over-excitation records have relay and breaker signals.

### Changed
- **Pop-ups, in the whole app** (RKS): only the pop-up opened last is active. Escape closes one pop-up at a time, the last one first. Only the last one scrolls and takes keys; the page and the pop-ups under it stay where they are.

### Fixed
- A record type set by hand stayed for the records opened after it, so a transformer record could be assessed as a line. It is now found again for every new record.
- Transformer record: a side whose current only falls (Side-2 during a fault inside the transformer) was reported as carrying fault current.
- Transformer record: the peak 2nd and 5th harmonic of a fault included the cycle of the inception and of the clearing when the load was high.
- The rated voltage of an over-excited transformer (more than 20 % above rated) was taken from the measured voltage.
- The event report of a transformer record held line fault results; it now holds the transformer results.
- Transformer Checks: the setting names were cut off behind their boxes.
- An inrush that dies out within about three cycles was called a fault, sometimes with CT saturation. Noise before the energisation could move its start.
- CT saturation: a CT that saturates within a few ms of every half wave gave "No saturation found", and the clearing time of such a fault came out too early in the transformer analysis. A clearing of the current was sometimes taken for saturation.
- Over-Excitation (V/f): up to 2 % too high when the frequency is not nominal. The rated kV of an over-excited transformer could be taken as phase to ground.

## [1.70.0] - 2026-12-29

### Changed
- **Light and dark theme** (sheet SN 44.7): neutral graphite and paper grey in place of navy blue and white, with one muted petrol accent. Black, white and glaring colours are gone from the surfaces and the text, and the toolbar buttons are quiet; red is kept for Fault Analysis, faults and delete. All text has a contrast of at least 4.5 to 1. The colours of the signals and of the cursor lines are as before, and prints are black on white.
- **Fault Checks in print** (RKS SN 13.3): a summary on one page (record, fault, and the result and finding of every check with the page of its details), then the details of each check. A check that needs a page or more starts on a new page, short checks share one, and tables and charts are not cut. The details of all checks are printed, also of those closed on the page; a list in the print pop-up limits them to the open checks or to the summary page.
- L / R synchronisation (C17): offsets and trigger time differences of 1 s or more are shown in seconds, not in ms.

## [1.68.0] - 2026-12-27

### Added
- **L / R synchronisation without GPS**: a new way that finds the time offset from the line data. The voltage before the fault of one end is carried over the line with R1, X1 and B1 and compared in angle with the other end. For a line that was dead before the fault, the phasors during the fault are used. Reversed currents at one end are recognised.
- The synchronisation pop-up has two more modes (Phasors Over the Line, Fault Inception) and shows the offset of each way side by side.
- 62 local / remote record pairs with a known time offset in `examples/synchronisation`, with their generator and the results.

### Changed
- Automatic L / R synchronisation: GPS time stamps come first when the time quality codes of both records are good, then the phasors over the line, then the fault inception. Time stamps without a quality code are used when one of the other two confirms them (C17). In the 62 pairs the largest error is 0.05 ms with line data and 0.40 ms without (up to 2.0 ms before).
- The fault inception for the synchronisation is found from voltages and currents against the cycle before, at the measured frequency.
- Trigger time stamps that would leave the two records without a common time are no longer used; a note says so.
- Multi-rate records and records timed by time stamps are resampled with 4-point cubic interpolation, not straight lines (C8). On a 2 kHz section shown at 10 kHz the largest error falls from 0.30 % to 0.01 %.
- RMS, phasors and harmonics use a window of exactly the chosen cycles when a cycle is not a whole number of samples (C21). For 60 Hz at 1000 samples per second the ripple of the magnitude falls from 4.0 % to 0.1 %, and the false distortion of a pure sine in the harmonic table from 12 % to 3 %. Records with a whole number of samples per cycle give the same values as before.

## [1.67.0] - 2026-12-27

### Changed
- Fault Checks, Fault Direction (RKS R3.12): **Dynamic Limits** and **Horizontal Grid** are on a line of their own (Options), each switch with its name beside it.
- Fault Checks, Fault Signature (RKS D7.4, D7.5): the rows after the lowest phase-phase voltage are removed. **Faulty Phase Voltage** compares the faulty phase with its value before the fault. **Faulty Phase-Phase Voltage** says Unlike when the two faulted phase voltages differ by more than 15 % of pre-fault, Fits when they are alike and the phase-phase voltage fell by 5 % or more, Note when they are alike but it hardly fell. The tables of every stage have the same column widths.
- Impedance Analysis (sheet SN 30.31): the Phase-Phase and Phase-Ground plots open side by side, and each prints on a page of its own.
- Zone builder (sheet SN 30.32): the window is wider and its table fits without a horizontal scroll bar.

### Fixed
- Transformer Analysis, found by the new test records: a sympathetic inrush on top of load was reported as a fault with CT saturation, and a fault whose CT saturates was reported as an inrush when the load before it was small. The voltage dip is now measured while the 2nd harmonic is there, against the voltage at the start of the record.

### Added
- `examples/transformer`: nine simulated transformer records (inrush, sympathetic inrush, over-excitation, faults with and without DC offset and CT saturation, load) with their generator and the expected results.

## [1.66.0] - 2026-12-26

### Added
- **User manual with pictures**: 31 pictures of the current screens in the Help guide (F1) and in the README, the main ones with numbered parts. In the guide, a click on a picture enlarges it. The pictures load with the guide, not with the app, and are then kept for offline use.
- Help guide: a tour of the screen, a five-minute practice, one page with all keyboard, mouse and touch shortcuts (also the ones that were not listed: arrow keys for the cursors, Enter and Esc in T1 / T2, arrow keys in Canvas Order and in the L / R offset), and a page with tips and troubleshooting.
- Practice records in `examples/getting-started`: a made-up A-G fault seen from both ends of a line, with their generator.

### Fixed
- Phasor View: the arrows of one diagram are drawn to one scale. When one phase was shown in kA and the others in A (or V and kV, A and mA), its arrow was 1000 times too short, so the faulted phase seemed to be missing. The numbers were right.
- Event report: the fault analysis results have space between label and value, and the chart captions give the group name and its signals.

## [1.65.1] - 2026-12-26

Fixes from the bug check of 1.64.3 (the rest of C1 to C31, numbered as in the sheet tab "Bug Check Comments").

### Fixed
- Correct trigger time: a second correction no longer moves the time axis away from the trigger (C1), and the L / R synchronisation uses the new trigger at once (C16).
- Analog tables: per-unit, ohm and other values without a smaller unit are no longer multiplied by 1000 when they are below 1 (C2).
- Two-ended fault location: the negative-sequence methods give no result for a three-phase fault; they were chosen as the best result and were up to 18 km off (C3).
- Fault Analysis: the chosen voltage and current groups are kept when a group is renamed or its signals are shown as phasors (C). When a chosen group is no longer there, a message asks to choose again; another group was used without notice. The groups used are shown with the results when the record has more than one (C4).
- Opening files: two records dropped together are refused with a message, a CFG and DAT with different names are opened only after a question, and a JSON beside a single CFG or DAT no longer hides the missing file (C5). A configuration dropped together with a record is applied after the record is open, also for large records (C13).
- COMTRADE export: commas in channel names and units no longer shift the fields of the CFG (C6). A channel skew in the CFG is kept on export, and a note says that it is not corrected (C11).
- Channel names: "CH" and a number are removed only at the start of a name, so BRANCH1 IA and BRANCH2 IA stay apart in lists; the reference signal and the parallel line IN are kept by their full names (C7).
- Records without a sampling rate in the CFG: the highest rate in the time stamps is used, so a short fast part is no longer thinned out (C9).
- Blank, zero or unreadable start or trigger times in the CFG: time 0 is the first sample, with a note (C10).
- Spaces around channel names in the CFG no longer stop the automatic 3-phase groups (C12).
- Save Configuration also keeps the signal edits (names, units, factors) and the chart order (C14).
- 2013 records with nanosecond times are read in nanoseconds (C15).
- Zone builder: the direction boundaries no longer let the zone reach into the reverse direction (C18).
- Mutual compensation in secondary values uses the CT ratio of the parallel line as well as that of the line (C19).
- RMD impedance: a three-phase fault, with hardly any negative-sequence current, gives the plain loop impedance with a warning (C20).
- 3-phase power traces are not drawn from other signals after one of their groups is removed (C23), and their angle no longer depends on the reference angle (C24).
- L / R synchronisation by time stamps takes different UTC offsets of the two records into account (C25).
- CFG files with another revision year from 1999 on (for example 2001) are read as the 1999 layout, not as 1991 (C26).
- Binary CFF files whose data begins with a byte that looks like a line end are read correctly (C27).
- Samples left out of the DAT leave a gap that is bridged and reported as missing samples; everything after them was shown too early (C28).
- Phasor channels (C): Real and Imag follow the reference angle, as the angle does (C29).
- Auto-reclose in the fault summary: a "definite time" signal is no longer read as a lockout, nor a trip coil supervision signal as a second trip (C30).
- The message "No fault found" says that the automatic timing needs at least two cycles before the fault (C31).

## [1.65.0] - 2026-12-24

### Added
- **Fault Checks**, a new section (View menu, off until switched on): one line for each check with its result, opened for the settings, tables and charts. Printed with the report, kept through a refresh.
  - **Record quality** (W1): dead phases, phase order, reversed polarity, power direction, neutral against the sum of the phases, clipping, offset, missing samples. The fault headsup says so when something is found.
  - **Fault timeline** (D1): the stages of an evolving fault, with the duration, current and distance of each.
  - **Source impedance and SIR** (S1): Zs of each sequence from the change the fault makes, fault level, SIR.
  - **Distance relay operation** (R1): when the impedance entered each zone (RIO file or zone builder), the expected trip time with the zone delays, and the actual trip: correct, late, too early, unwanted or missing.
  - **Fault direction** (R3): negative- and zero-sequence impedance, memory voltage, and the conventional torque elements (90° connection, 67N, 67Q), compared with the relay's own direction signals.
  - **Superimposed (delta) waveforms** (D2): Δv and Δi, with the direction from their signs.
  - **Peak current, DC offset and X/R** (E3), with a check against the breaker rating.
  - **Healthy-phase overvoltage** (S4) and whether the network is effectively earthed.
  - **Power swing and out-of-step** (S2): blinders, angle between the systems, pole slips, trips during a swing.
  - **CT saturation** (E2): the saturated parts and the current the CT should have given, and a knee voltage check.
  - **Fault signature** (D7): the sequence components of each stage of the fault against its fault type (ΔI2/ΔI1, ΔI0/ΔI1, angle of I2 against I0 and I1, V2, V0, lowest voltage).
- After the first review (RKS, 2026-12-24):
  - Distance relay operation: zone delays are read from the RIO file (TRIPTIME) or the zone builder (new **Delay** column, also written to the exported RIO); a zone builder button in the check; **Zone timers start** at each zone entry or at the first pickup (Siemens); a relay signal can be chosen for each zone, with the relay's own pickup, held and operate times; a zone signal after the trip is disregarded; coloured result column; tables fit without a horizontal scroll bar.
  - Fault direction: the settings say which element they belong to, and each torque element has a phasor plot of the operating current against the polarising voltage.
  - Peak current: **Chart shows** a chosen phase or all fault phases with their DC parts.
  - Record quality: hidden groups are not tested, a measured IN is no longer compared with 3I0, and VT / CT circuit supervision by sequence components is added.
  - Superimposed waveforms: 5 cycles back by default. Fault timeline: the neutral current is always the calculated 3I0.
  - Power swing: V and I coherency (three phases together, smooth I1, V1 falling as I1 rises), which also finds a swing that stays outside the blinders.
  - Source impedance: the nominal voltage is **Vnom** in the Source impedance panel of Fault Analysis.
  - Fault Checks header: an icon for Open all / Close all.
- After the second review (RKS, 2026-12-24):
  - Times of the Fault Checks are on the record's own time axis, as the other charts, and the cursors C1 and C2 are drawn on the time bars and charts (they follow without the checks being run again).
  - Distance relay operation: the delay boxes are gone; zones and delays come from the RIO file or the zone builder, whichever was chosen last, with a RIO import button beside the zone builder button and a question before the source changes. The bars show for each zone the time inside it, the expected trip and the relay's own zone signal (a Relay bars switch shows or hides the relay rows). Dashed lines with a coloured name flag and a legend mark the fault inception, the relay's first pickup, each further zone pickup, the relay trip and the breaker opening. The table uses the full width and cannot get a scroll bar. The Zone builder and Import RIO file buttons carry their names. Zone timers start: Auto (each zone entry, or the first pickup when only that fits), At each zone entry, or At the first pickup. C1 and C2 have their own flags in the diagram, the relay rows are switched with a slider, times are in whole milliseconds and the explanatory notes are removed from the check (they are in the Help guide).
  - Fault direction: settings on two lines (sequence impedance method, torque method), operating angles (± ROA) for the phase and earth torque elements, and the red line named as the fault time.
  - Peak current: any of the three phases, or all three, can be drawn.
- Shortcut key Shift+F2 shows or hides the Fault Checks section and scrolls to it (F2 stays Fault Analysis); shown in the View menu, the Help guide and the README.
- After the third review (RKS, 2026-12-25):
  - Labels, setting names and table headers of the Fault Checks have a capital on each word; table rows are higher.
  - Charts of the Fault Checks: the cursors C1 and C2 are dots on the traces (also on the impedance path of the power swing check), and the legend names them and the fault time line.
  - Distance Relay Operation: new column order with a ΔT beside each pair of times, a short source line ("Imported RIO" or "Zone Builder" with the zone times), the line legend removed (every line carries its flag), and the question before the source changes in the design of the app's other pop-ups.
  - Fault Direction: Z0F and Z0R limits, three phasor plots of the phase elements at the cursors, notes under the plots removed.
  - Peak Current: the DC part at inception also as a current. Fault Signature: shorter table headers and note.
- After the fourth review (RKS, 2026-12-25): the zone-source question comes right at the click on Import RIO File (not after the file is chosen, and not when no zones were built); Derived and Relay buttons in place of the Relay Bars switch; no ΔT after Relay Held; a zone that did not trip because another tripped first shows "tripped by" that zone; Fault Direction has static or dynamic limits (SEL form), 67N and 67Q plots at the cursors and more room above the traces; the cursor dots on the charts carry no text (the legend names them); Fault Signature compares the phase-phase and the phase voltages of a two-phase fault with their pre-fault values.
- After the fifth review (RKS, 2026-12-26): sheet SN 56.14 the View menu stays open while canvases are ticked or unticked; 56.15 the "Two-ended location: open the remote (R) record" hint is removed; 56.16 T1, T2 and ΔT are shown and typed in ms with one decimal (three for records sampled faster than 20 kHz), also when the time axis is in seconds; 56.17 the 44 browser message boxes are now pop-ups in the app's own design. Fault Checks: the RIO question also comes when the zones on the plots were made automatically from the line parameters; the distance table fits its texts on narrow windows; Fault Direction names Z2F, Z2R, Z0F and Z0R on the chart, has a Horizontal Grid switch, and the automatic Z2R is Z2F + 1 / (2 In) Ω secondary; Fault Signature tests that the two faulted phase voltages of a two-phase fault fall alike.
- Labels, headers, buttons, menu items and list entries of the whole app are in Title Case (RKS); small words (and, of, with, at ...) and units (ms, pu, km ...) stay small, and sentences, hints and signal names are left as they are.
- Fixes from the bug check (sheet tab Bug Check Comments, C22 and C32 to C46):
  - C32 the fault end is found from the pre-fault phasor difference and the sample peaks, so a larger load after clearing no longer stretches the fault (this also corrects the fault summary and Fault Analysis timing). C33 less than two cycles before the fault gives Check. C43 a load that was switched off is not called a fault.
  - C22 RIO zones without CT / VT ratios are taken as secondary ohms on the R-X plots and in the distance check, with a note. C34 the settings memory of the distance check follows the zone content. C35 phase and earth zones of the same name keep their own delays. C40 delays that are not in the file are marked assumed. C36 ohm settings follow the P / S switch.
  - C39, C46 the Auto trip signal is the distance trip first, then the first trip, and the result names it. C44 a second fault in the record is named and not checked; a trip after the fault current ended is not judged.
  - C41, C42 the measured frequency is used for the delta waveforms, the DC fit, X/R and CT saturation. C37 the overvoltage verdict also uses the highest healthy-phase voltage. C38 with more than 10 % CT saturation the current-based checks show Check. C45 a reversed or missing voltage is no longer called a wrong phase order.
- Impedance Analysis (sheet SN 30.30, RKS): only one zone source is active and drawn on the R-X plots, the imported RIO file or the zone builder, whichever was loaded or chosen last. A pop-up asks before the source changes (importing a RIO file while zone builder zones are in use, or opening the zone builder while RIO zones are loaded). The Fault Checks use the same source.
- `examples/fault-checks`: the simulated test records of the Fault Checks with their generator and the expected results.
- Fault Analysis: **Eriksson** location method (L1), beside the existing ones, for phase-phase and phase-ground loops, and a **Source impedance** panel for it. The local end is measured from the record and the far end is taken from the other tab's record when they are left empty.

The existing location methods, impedance methods and results are unchanged.
## [1.64.3] - 2026-12-23

### Changed
- Impedance Analysis: the **Zones** (zone builder) button stays in the section header while a RIO file is imported (it was hidden then since 1.53.0, sheet SN 30.25) (MAA).

## [1.64.2] - 2026-12-23

### Changed
- Impedance Analysis: the side by side button is to the right of the Zones (zone builder) button (MAA).

## [1.64.1] - 2026-12-23

### Changed
- Impedance Analysis: R, X, Z and θ at the mouse are spaced apart and each has a fixed place, wide enough for the largest value the plot can show, so they no longer move with the mouse (MAA).

## [1.64.0] - 2026-12-23

### Added
- Impedance Analysis: the values at the mouse also give Z and θ, as R, X, Z, θ separated by commas, with three decimals (MAA).

### Changed
- Impedance Analysis: on a narrow R-X plot (side by side) the R axis title is at the left end of the axis, clear of the values at the mouse.

## [1.63.1] - 2026-12-23

### Changed
- Impedance Analysis: the R and X values at the mouse are in the regular text size of the plot (MAA).

## [1.63.0] - 2026-12-23

### Added
- Impedance Analysis: with the mouse over an R-X plot, the R and X values at the mouse are shown at its bottom right corner, in small figures with three decimals (MAA).

## [1.62.0] - 2026-12-23

### Added
- Impedance Analysis: a **side by side** button in the section header shows the Phase-Phase and Phase-Ground plots next to each other. The choice is kept with the view (MAA).

## [1.61.0] - 2026-12-23

### Added
- Impedance Analysis, **keys**: hold **Ctrl** for the hand tool and **Shift** for the aspect lock; both go off when the key is released. They work after a click on an R-X plot, until another chart is clicked (MAA).

### Changed
- Impedance Analysis: the hand button, when on, looks like the table button (no glow) (MAA).

## [1.60.0] - 2026-12-23

### Added
- Impedance Analysis: a **hand button** on each R-X plot, left of the padlock. While it is on it glows, the cursor over that plot is a hand, and a left-drag pans the plot. Click it again for the normal cursor and box zoom (MAA).

### Changed
- Impedance Analysis: an R-X plot that is zoomed right out can now be panned (by the hand, a right-drag or a finger); before, its edges stopped at the zoom-out limit, so with no zones it could not move at all.

## [1.59.0] - 2026-12-23

### Changed
- Phones: the **bottom bar** shows P / S, phase sequence, C1 / C2, L / R, help and theme on one line on every upright phone (help or theme used to wrap to a line of its own on many), with C1 / C2 now third (sheet SN 5.4). The desktop header is unchanged.

### Fixed
- Transform View, **dq0 with a signal as Ref Angle**: d and q now turn with that signal's angle at every instant. They used its angle at C1 for the whole record, so on a real record (system a little off 50 Hz) d and q drifted into slow sine waves and changed whenever C1 was moved. With phase A voltage as the reference, a balanced voltage of peak A now gives d = A and q = 0 all along the record. While the reference signal is dead its last angle is held. αβγ and Absolute (0°) are unchanged (sheet SN 58.1).

## [1.58.0] - 2026-12-22

### Added
- Impedance Analysis: a **padlock button** beside the table button of each R-X plot locks its aspect ratio. Zooming the R or X axis then zooms the other axis with it (MAA).

### Changed
- Impedance Analysis: the R-X plot has a **fixed range**. The X axis runs over ±120 % of the largest reactance of the load cut-out edge and the zones shown (load cut-out edge at 12.5 Ω: ±15 Ω), and R runs on along the whole width of the diagram at the same scale. It never zooms in or out to take in the locus; the parts outside are not shown. With no zones the range is ±100 Ω (it was fitted to the locus). Zoom, pan, Fit and double-click by hand work as before (MAA).
- Impedance Analysis, **on the boundary**: the size of a C1 / C2 point now depends only on its loop impedance and the zone's boundary impedance in ohms, not on pixels. It is twice the size while the two are within 2 % of each other and the normal size otherwise, at any zoom or plot size (MAA).
- Impedance Analysis: the locus is solid and twice as thick along the path travelled up to cursor C1, and 60 % transparent ahead of it (MAA).
- Impedance Analysis: the C1 / C2 tables have a fixed size and show Z, θ, R and X with three decimals, so they no longer change size while a cursor moves (MAA).

### Fixed
- Impedance Analysis: on a wide plot the tops of the zones were cut off, because the ±100 Ω limit of the long R axis also held back the X axis.
- Print: the R-X plots keep their true shape (they were squeezed to the paper width).

## [1.57.0] - 2026-12-22

### Changed
- Header bar: the **P / S** buttons are now left of the L / R buttons, without the SCALE text above them (sheet SN 44.4). For COMTRADE 1991 records, which have no primary / secondary data, they are greyed out on phones too.
- **Phase sequence** is a pair of icon buttons between P / S and L / R: a star with an arrow clockwise for ABC, counter-clockwise for ACB. It replaces the Phase Seq list, also in the phone settings (sheet SN 44.5). On phones narrower than 375 px only the one in use is shown, and a tap switches it.
- Travelling Wave (Bewley) **prints on one page**: the texts above and below are left out, the result cards show only the distance, "doubtful" and the error, and the waves of the two ends are listed side by side, the 14 largest of each (sheet SN 53.6). The screen is unchanged.

### Removed
- Fault Analysis, line parameters: the **C1** box of 1.55.0. B1 holds the same line data (sheet SN 44.6). A line-parameter file that gives only C1 still fills in B1.

### Fixed
- Print: with *Analog & Math Traces* unticked, the ticked analysis sections (Phasor, Harmonic, Impedance, Fault Location, Travelling Wave ...) were left out too, so printing only one of them gave a blank page.

## [1.56.0] - 2026-12-22

### Changed
- **Travelling Wave (Bewley Lattice) redesigned** (sheet SN 53). The waves measured at the local bus, the lattice and the waves measured at the remote bus are side by side on one time axis. Each detected wave is joined to its bus by a dotted line, so it can be seen whether the lattice matches the records, and the text above counts how many waves do (SN 53.1). It replaces the green trace. The L and R tabs show the same picture, and all distances are from the local bus.
- Result cards: double-ended, single-ended from the local bus, single-ended from the remote bus, and a reference. Each single-ended card lists both readings (fault reflection, far-bus reflection) and ticks the one taken. They replace the Single-ended / Double-ended list. The double-ended card gives a result only when both records are on GPS time, as before, and otherwise says what is missing (SN 53.3).
- The **d** box is now **Known location** on the reference card: the lattice is drawn for it and each method shows its error (SN 53.2).
- A table of all the detected waves: arrival, polarity, size, lattice path and difference to the lattice.

### Added
- Settings: signal (current or voltage), modal component, travelling-wave extraction, detection sensitivity, single-ended choice, wave speed (now in km/s) and time window (µs), with a button that sets both back to automatic.
- Detection with a differentiator-smoother, a threshold drawn as a band, and arrival times between samples.

### Fixed
- Single-ended: a fault too close to a bus for its reflection to be separated gave a wrong distance (about 2.9 km for a fault at 1 km). It now gives none and says why.
- Results from waves barely above the noise (a fault near a voltage zero), or far from the other results, are marked **doubtful**; before, such a double-ended result could be tens of km off without a warning.

## [1.55.0] - 2026-12-22

### Added
- Fault Analysis, line parameters: a **C1** box (µF/km, optional) beside B1. C1 and B1 are the same line data (B1 = 2πf·C1 at the record's line frequency): typing one fills in the other. C1 is saved in the line-parameter JSON and shown in the event report; a file or saved view from before 1.55.0 gets C1 from its B1.

### Changed
- Travelling Wave (Bewley): with the v box empty, the **wave speed is worked out from X1 and B1 (or C1)**, v = 1/√(L1·C1) = ω/√(X1·B1), instead of the fixed 294 km/ms (e.g. 286.8 km/ms for the sheet's line). The box shows it as its placeholder and the text under the lattice says "from X1 and B1". A v typed in is always used, and without B1 / C1 the default stays 294 km/ms.
- View menu: a section hidden or folded with its own eye on the page **stays ticked** in the View menu (as in the print dialog since 1.54.0); the tick goes off only when the section is switched off in the View menu (or a View preset / the print dialog). Clicking a ticked item switches the section off (sheet SN 56.13, RKS).

## [1.54.0] - 2026-12-21

### Changed
- **Default view** of a newly opened record: the analog charts, Digital Event Chart, Signal Timing and Sequence of Events. Phasor View, Harmonic View, Impedance Analysis, Fault Location, Travelling Wave (Bewley), Transformer Analysis and Transform View start switched off; switch them on in the View menu or with a View preset (Fault study, Show everything). A refresh or an L / R tab switch keeps the view as it was (sheet SN 56.12).
- **Print dialog ticks follow the View menu**: a section switched off in the View menu is unticked; a section hidden with its own eye on the page stays ticked and is printed (it is shown for the print and hidden again after it). Changing a tick switches the section on or off in the View menu, as before, but no longer unhides a section hidden with its eye (sheet SN 56.13).

## [1.53.0] - 2026-12-21

### Added
- Harmonic View: a **%** button on each bar chart (beside the Table button) hides or shows the values on top of the bars; on by default, kept with the view, and the print follows it (sheet SN 28.9).
- Events headsup: an orange eye icon in the title bar hides all orange signals (high for the whole record) and shows them again; the top line says how many are hidden ("· 2 orange hidden"). Kept in the browser (sheet SN 57.8).
- Travelling Wave (Bewley lattice): the measured current waves of the record are drawn on the lattice (green): the change per sample of the aerial-mode current used for the detection, noise taken off, rightwards from this record's bus and placed so the first front sits on the first arrival. When the lattice fits the record, the later spikes fall on the arrival dots (sheet SN 53.1).

### Changed
- Travelling Wave: **Double-ended is offered only when both records are on absolute (GPS) time**: both CFG trigger time stamps present, L / R sync not manual, time stamps within 5 ms of the fault-inception sync, and a COMTRADE 2013 time quality code of 0-5 (10 µs or better) where given. Otherwise the option is greyed out with the reason, and the section stays single-ended (sheet SN 53.3).
- Transform View: dq0 follows **Ref Angle**. With a signal chosen, d and q turn by that signal's angle at C1 (as the phasors do), so it sits at 0°; Absolute (0°) is unchanged and αβγ is a fixed frame (sheet SN 58.1).
- Impedance Analysis: the **Zones** (zone builder) button is hidden while a RIO file is imported and comes back when the imported zones are removed (sheet SN 30.25).

### Fixed
- Travelling Wave: a double-ended result more than 2 % beyond either end of the line (a front missed or taken from noise, e.g. a fault at a voltage zero, which launches almost no wave) is no longer used; the section falls back to the two-ended impedance distance. Found with the 840 simulated record pairs of sheet SN 53.5 (up to 2368 km was shown before).

## [1.52.0] - 2026-12-20

### Added
- **Transform View (αβγ / dq0)** (sheet SN 58, first version): a new section (View menu, Canvas order and Print list too) with one card for each three-phase voltage or current group: the Clarke components α, β, γ or the Park components d, q, 0 over time (cursors and zoom as on the analog charts), the αβ or dq locus over the time range shown with the C1 / C2 points, and a table of the values at C1 and C2 with the length and angle of the space vector. **αβγ** / **dq0** in the header switches the transform. Amplitude-invariant (a balanced set of peak A traces a circle of radius A); γ is the zero-sequence part. Park turns with the absolute reference angle (a sine at 0° at the trigger, following AFC), so in steady state d and q are the real and imaginary parts of the positive-sequence phasor (peak). Phase Seq ACB swaps b and c. Help guide section added.
- Harmonic View: each bar shows its value (% of the fundamental) on top; narrow bars turn the text upright (sheet SN 28, MAA).

### Changed
- Impedance Analysis: the R-X plot is fitted to the zones shown (imported RIO or zone builder), as close as they allow even inside the ±100 Ω limit, and no longer to the C1 / C2 points, so it stays still while the cursors move along the timeline (sheet SN 30.24, MAA). With no zones it fits the whole locus over the time range shown. Zoom, pan, Fit and double-click work as before.
- Events headsup: signal names stay on one line (the panel opens up to 85 % of the window wide, and scrolls sideways beyond that) (sheet SN 57.1). Floating, it resizes from every side and corner (left, right, top, bottom; the 1.51.0 bottom-left grip is the bottom-left corner); docked, the left edge sets the width and the new bottom edge its height, which is remembered (sheet SN 57.4).
- AFC Source and Ref Angle list only signals whose chart is shown; the lists follow when a chart is hidden or shown. A signal already chosen stays listed (and in use) while its chart is hidden (sheet SN 56.11).

### Fixed
- RIO zones kept from an earlier session (after a refresh or from a saved view file) are read again from the RIO text, so phase-phase (LL) zones go only on the Phase-Phase plot and phase-ground (LN) zones only on the Phase-Ground plot, also when they were saved by an older version. A FAULTLOOP spelling the app does not know falls back to the zone label (sheet SN 30.23).

## [1.51.0] - 2026-12-20

### Changed
- Events headsup: the list is now a table with three columns and headings: **Signal number** (the binary channel number from the .cfg), **Signal Name** (left aligned, in green) and **Activated since (in ms)** (the time the signal last went high before C1, ms from the trigger). The headings stay on top while the list scrolls.
- Events headsup: it opens as wide as needed to show, on one line, the name of every binary signal that goes high anywhere in the record (and the widest time), so its width stays the same as C1 moves and other signals come on. At most 60 % of the window, where a longer name wraps; set again when another record is opened. Dragging the edge still resizes it.
- Events headsup: a signal that has been high from the start of the record up to C1 shows **Beginning** as its time, in place of the `≤` time. Only a signal that is high for the whole record (from its first sample to its last) has its name in orange instead of green. A note under the list explains both.
- Events headsup: a **pin** beside each signal number. A pinned signal is listed at the top, on a blue bar, while it is high, and is not listed while it is low. Click the pin again to unpin. Pins are kept in the browser by signal name, so they carry over to the next record from the same relay.
- Events headsup: a second resize grip at the **bottom-left** corner, next to the bottom-right one. Dragging it moves the left edge and the bottom; when the panel is docked it sets the width.
- Events headsup: times in the Activated since column are whole milliseconds (25, not 25.187). The tooltip still gives the exact time.

## [1.50.0] - 2026-12-20

### Added
- Impedance Analysis, **zone entered**: while the impedance of a shown loop at cursor C1 lies inside a distance trip zone (RIO or zone builder), that zone's boundary is drawn thicker (4.5 px instead of 1.6 px), and thin again when C1 moves out. C2 is used when the C1 points are switched off. The load characteristic and non-trip zones are left out.
- Impedance Analysis, **on the boundary**: a C1 or C2 point that sits on a trip zone's boundary (within 4 pixels of the line as drawn) is shown twice as large (radius 12 instead of 6). Zooming into the plot makes the test finer.
- The Help guide (Impedance Analysis) describes both.

## [1.49.0] - 2026-12-19

### Added
- **Events headsup** (View → Events headsup, or F4): a panel docked on the right that lists every binary (digital) signal that is high at cursor C1. The top line gives the C1 time and the count ("C1 103.018 ms · 12 of 134 high"); then one line per signal in channel order, the name in green and "since" the time it last went high before C1 (ms from the trigger). Hover a line for the time of day and how long it has been high. A signal high from the start of the record shows "since ≤", because it went high earlier. It follows C1 as it moves. The left edge sets the panel width; dragging the title bar takes it off the side to float anywhere (the bottom-right corner resizes it, ⇥ docks it again). Mouse or finger; place and size are remembered, and it opens again after a refresh if it was open. × or F4 closes it. The Help guide and the keyboard shortcut list include it.

## [1.48.1] - 2026-12-19

### Fixed
- Keyboard: a blue ring now shows which button, box or menu has the keyboard focus (it was invisible everywhere). Mouse clicks on buttons don't show it.
- Pop-up windows (Fault Analysis, Export, Help and the rest) are announced as dialogs to screen readers; the keyboard moves into the pop-up when it opens, Tab stays inside it, and closing it returns to the button that opened it.
- Toolbar on screens narrower than about 1720 px (most laptops): it now uses two rows, settings on top and buttons with T1, T2, ΔT, Help and Theme below, instead of pushing T2, Help and Theme off the right edge. Wide screens and phones are unchanged.
- Light theme: cursor times, C1 / C2 / C1−C2 column heads, SOE High / Low and cursor columns, blue section titles and grey labels use darker shades so the text is readable on white (light-theme contrast failures went from 449 to 42; the rest are channel colours, kept to match their traces). The chart lines keep their colours.
- The toolbar setting names (Methodology, AFC Source, RMS Win, FFT Win, Ref Angle, Phase Seq, ROCOF Win) are linked to their boxes for screen readers.
- Phones: bigger tap areas for the trace colour boxes, the ? help buttons, the T1 / T2 time boxes and the L / R tabs (desktop sizes unchanged).
- Phones: the automatic Fault summary opens just above the bottom cursor bar instead of over the first chart.
- The toolbar setting names and the File menu section names are a little larger (11.5 px instead of 10.4 px).
- Faster first load: the Excel library (880 KB) is fetched only the first time an SOE Excel export is made, not on every page load. It is still kept for offline use.
- Fault summary card: a thin full border in the state colour instead of the thick stripe down its left side.
- Devices set to reduce motion: menus and the Fault summary fade in without sliding.
- Coloured buttons with white text or icons (P / S, L / R, Fault Analysis, view, save / load, export, C1 / C2 chips and others) use one shade deeper of the same colour so the white reads clearly (at least 4.6:1). Dark-theme grey labels and red warning titles are a touch lighter for the same reason.
- Phones: the chips in Fault Analysis / Impedance / Harmonic, the zoom-fit buttons and the × that closes a pop-up are bigger to tap.
- Screen readers: names for the T1 / T2 boxes, each trace colour box ("Trace colour for …"), group name boxes and the Time Line signal list; the chart area is marked as the main part of the page.
- The delete-warning box uses a light amber border all round instead of a stripe down its left side.

## [1.48.0] - 2026-12-19

### Added
- Example records: the simulated local / remote travelling-wave records (sheet SN 53.4) are in the repository folder `examples/travelling-wave` with their README and generator; the Travelling Wave help links to it.
- Chart of a channel taken from another record (Parallel Line Effect, From another record…): a **Δt ms** box for a manual time correction (+ moves it later), applied again whenever it is changed; Fault Analysis follows it (sheet SN 29.29c).

### Changed
- From another record…: the new channel is named INp by default; the dialog no longer has the extra offset field (it moved to the chart) or the text below the name; the line-up message says that the fault current inceptions are lined up, and that the triggers are used only when an inception is not found (sheet SN 29.29a, b, d). The other record's own samples are kept, so the offset can be changed later; a channel added by 1.47.0 keeps working and its Δt moves its stored samples.
- Load Configuration: a JSON that is not loaded now shows the reason in the app's own warning pop-up (file name, reason, OK) instead of a browser alert (sheet SN 56.8).

### Removed
- Fault Analysis location method Impedance magnitude (|Z loop| / |Z1|) (sheet SN 29.25). A saved setting that used it falls back to Reactance.

## [1.47.1] - 2026-12-18

### Changed
- The Chart setting of 1.47.0 (As set / Instantaneous / RMS) is removed again; the C/A switch on each chart stays as it was (Nahid, sheet SN 56.9).
- Hover read-out: on an instantaneous (A) chart each voltage and current shows its sample value and its true RMS (RMS Win, as in the value tables) side by side, under Inst and RMS headings. Complex (C) traces, frequency and ROCOF keep one value (sheet SN 56.9).
- Phones: Scale P / S moved from the folded settings to the bar at the bottom of the screen, next to C1 / C2 and the T1 / T2 times (the times now sit in one row under the buttons).

## [1.47.0] - 2026-12-18

### Added
- Phasor View: a third circle per diagram for C1 − C2 (each phasor at C1 minus the same phasor at C2, vector subtraction, own scale); in print the three circles fit side by side (sheet SN 27.9).
- Fault Analysis, Parallel Line Effect: **From another record…** reads the parallel line's IN from another record (CFG + DAT or CFF) without opening it, lines the two records up by fault inception (extra ms offset possible), resamples it to this record's sample times and adds it as a new analog channel (primary values, that record's CT ratio), chosen as the parallel line IN; kept on refresh and in a saved configuration (sheet SN 29.29).
- Line parameters: a Remarks field (up to 40 characters), exported and imported with the line parameters JSON and shown in the Fault Location summary; a JSON from before 1.47.0 (no remarks) still imports (sheet SN 29.30).
- Header setting Chart: As set (C/A) (default, as before), Instantaneous, or RMS (phasor) on every analog chart; in RMS the hover read-out adds the phasor angle (magnitude ∠ angle). Frequency, ROCOF and other scalar signals stay instantaneous (sheet SN 56.9).
- Units in English, German and Russian, as symbols or words (кВ, А, Гц, Вт, Ом, Volt, Ampere, Kilovolt …); a CFG that is not UTF-8 is read as Windows-1251 when it holds Cyrillic, otherwise Windows-1252 (sheet SN 56.10).

### Changed
- Record information shows the signals changed with Tools → Edit signals with their new name, unit and scale, and counts them (sheet SN 56.4).
- Load Configuration refuses a JSON that is not a configuration saved by the app, or one saved for a record with other channels, and says why (sheet SN 56.8).
- Impedance Analysis, Import RIO: more fault-loop spellings are recognised (L-E, PG, AN, L-L, PP, AB, LLL …) and a zone with no FAULTLOOP is placed by its label, so phase-ground zones stay on the PG plot and phase-phase zones on the PP plot (sheet SN 30.23).

## [1.46.0] - 2026-12-18

### Added
- Header bar: a Canvas order button (same as View → Canvas order…) (sheet SN 44.3, 55.2).
- Canvas order: click a section to select it (lightly highlighted), then move it with ▲ / ▼ (or the arrow keys), or drag it by its handle with the mouse or a finger (sheet SN 55.3).
- Tools → Edit signals…: every analog signal with its original name and unit from the CFG; type a new name, a new unit or a scale factor (default 1). The signal itself is changed, no new trace. A unit prefix works as in a CFG (V → kV multiplies by 1000); a 3-phase group that no longer fits after a unit change is regrouped. Signals used by a calculation (math / scaled / transformed trace, sequence components, summed CTs, AFC source, angle reference) are locked. Kept with the record; a new record starts without them (sheet SN 56.4).
- Header setting Phase Seq: ABC (default) or ACB. Sequence components, fault type detection, RMD, the negative-sequence and long-line location methods and the two-ended methods follow it; kept with the record (sheet SN 56.2).

### Changed
- Phasor, Harmonic and Impedance View: All is lit by default; a signal's button is lit only when it was picked by hand; signals whose chart is hidden are not listed (sheet SN 56.6).
- Ref Angle, Absolute (0°): angles are now read against a sine wave at 0° at the trigger time, as SIGRA shows them (was a cosine at 0° on the record's first sample, about 90° lower). Angles against a signal, impedances, sequence components and fault results are unchanged (sheet SN 56.3, Nahid: match SIGRA).
- AFC Source and Ref Angle lists no longer offer the ROCOF traces (sheet SN 56.5).
- A new record starts without the last record's Impedance Analysis RIO zones and Fault Analysis line parameters (not on refresh, tab switch, or a record opened in the R tab, which shares the local end's line) (sheet SN 56.7).

### Fixed
- With AFC Source set to a signal, every Absolute angle was turned by one sample (360°·f/fs, 18° at 1 kHz, 4.5° at 4 kHz): the reference now starts at 0 on the first sample, as with Fixed (Nominal) (found while checking sheet SN 56.3).
- A CFG with a blank or invalid line frequency made RMS, phasors and harmonics NaN; 50 Hz is now used, with a note (sheet SN 56.1).
- Travelling wave, double-ended: the automatic L / R sync aligns the fault inceptions, which removed the very arrival-time difference the method measures (a 30 km fault read as 62 km). The CFG time stamps are now used for it when both records have them and they agree with the sync within 5 ms (sheet SN 53.4, found with the new simulated local / remote records).
- Travelling wave: a B–C fault has no front in the Clarke alpha mode, so no wave was found; the beta mode is now used where alpha shows none (sheet SN 53.4).

## [1.45.1] - 2026-12-17

### Fixed
Fixes from the independent test report on 1.45.0 (Nahid). Records that opened correctly before open the same way.
- Units mA and mV were read as mega (16 mA showed as 16,000,000 A). A lower-case m is now milli (values in A / V); MA and MV stay mega.
- Missing samples (0x8000 in BINARY, 0x80000000 in BINARY32, a blank or unreadable ASCII value) were plotted as real values (a spike) or as NaN. They are now bridged by a straight line between the samples either side, so RMS, phasors and fault detection carry on through them; a note on opening and a "Missing samples" line in Record information give the count per channel.
- Two analog channels with the same name (e.g. two IA) shared hide / delete / group settings. The second is now shown as "IA (2)", the third "IA (3)".
- COMTRADE 1991 dates with a 4-digit year (12/01/2026) were read day first. 1991 dates are now read month first whatever the year length; a first number above 12 is read as the day (recorders that write dd/mm).
- A CFG that lists fewer channels than it declares, a file that is not a CFG, or an empty DAT stopped with a script error and nothing on screen. A message now says what is wrong (with the CFG line), and the record already open stays open.
- Station and channel names in a CFF that are not plain Latin (e.g. Bengali) showed as garbled characters: the CFG part of a CFF is now read as UTF-8, as the 2013 standard says (a CFF that is not valid UTF-8 is read as before).
- Export: COMTRADE 1991 files now follow the 1991 layout (3-field digital lines, no time-multiplier line). The record's station and device names (were "COMTRADE Export,Analyzer"), each channel's phase and circuit fields and the digital normal state are kept. The CFF data section tag is written "DAT BINARY: <bytes>" with the space.

## [1.45.0] - 2026-12-15

### Added
- View → Canvas order…: move the sections below the analog charts up and down (or back to the default); the page and print follow it, and it is kept with the record (sheet SN 55).

### Changed
- The sections always stand in one order, whatever order they are built or rebuilt in: Time Line, Phasor View, Harmonic View, Impedance Analysis, Travelling Wave (Bewley), Fault Location, Digital Event Chart, Signal Timing, Sequence of Events (or the user's own order). Bewley now comes before Fault Location (sheet SN 44.2).
- Header bar: Group signals, Transformed trace, Scaled trace, Math trace, Sequence components and Adjust trigger time are in the Tools menu only (sheet SN 44.3).
- Print: Harmonic View bars 50 % taller and its table rows 50 % taller; Impedance Analysis table rows 50 % taller; text size unchanged (sheet SN 25.5c, 25.5e).

### Fixed
- The Digital Event Chart could stand before Fault Location after the record type or line parameters changed (the Fault Location section was rebuilt at the end of the page) (sheet SN 44.2).

## [1.44.2] - 2026-12-15

### Fixed
- Phones: with a menu open, a tap on another menu only closed the first one (the phone's pretend mouse-over opened the new menu and the tap then closed it again). A tap now switches straight to the other menu (Nahid).

### Changed
- Phone menus work as in other phone apps: the menu bar stays at the top while scrolling; an open menu dims the page behind it and a tap there closes it without moving a cursor; menus slide in, scroll on their own and show tap feedback; a sideways swipe on an open menu moves to the next / previous menu; the settings icon closes an open menu. Desktop is unchanged.
- Tools → Sum CT currents has its own icon in the menu.

## [1.44.1] - 2026-12-15

### Changed
- Phones: the phone's Back button / gesture no longer leaves the app while a record is open. It closes an open menu or pop-up first, and otherwise asks to go Home with the Home button's own question (Save & Home, Home, Cancel). With no record open, Back works as before. Desktop browsers are unchanged (Nahid).

## [1.44.0] - 2026-12-15

### Changed
- The chart, zoom, touch and Excel libraries (Chart.js 4.6.2, chartjs-plugin-zoom 2.0.1, Hammer.js 2.0.8, SheetJS 0.18.5) are now kept with the app in `lib/` and served from GitHub Pages with it, so the app no longer depends on any CDN, also on a first visit (sheet SN 8, RKS). Unchanged copies from npm; licences in `lib/LICENSES.txt`. The offline cache follows them (cache v2).

## [1.43.1] - 2026-12-14

### Changed
- Phone layout: the row of toolbar icons is hidden to save space; every action is in the menu bar (Nahid). The settings row (Scale, Methodology, AFC source, windows, reference angle) is folded away too and opens from a settings icon at the right end of the menu bar or View → Settings (sheet SN 5, RKS); it folds again after a setting is changed or on a tap elsewhere (Nahid). Desktop is unchanged.

## [1.43.0] - 2026-12-15

### Changed
- Harmonic View table: back to one row per signal with the harmonics in columns, on screen and in print (Nahid: harmonics in columns, analog quantities in rows); the taller rows of 1.42.0 are kept (sheet SN 25.5c).
- Print: frequency and ROCOF charts share a page of their own (never with other charts), with compact value tables (sheet SN 25.5d).
- Frequency and ROCOF value tables: half the height of 1.42.0 (half the chart's default height), and the rows no longer grow when the chart is dragged taller; the chart cannot be dragged shorter than its default 300 px (sheet SN 52.5).

### Fixed
- Autoreclose from the breaker / 79 signals: a close sooner than 100 ms after the breaker opened (e.g. a bouncing breaker-closed contact) was taken as the reclosure, giving dead times like 4 ms. It is now skipped and the next close is used (sheet SN 47.12).

## [1.42.0] - 2026-12-15

### Added
- CT summing also from Fault Analysis, Line Signals: a "CT summing…" button opens the same Sum CT currents dialog over the pop-up, and the new line current is selected in the pop-up at once (sheet SN 29.28).

### Changed
- Fault location results depend only on the Location algorithms (PP / PG): the Loop impedance and the R, X, Z columns of the loop table now show the location loop (k0-compensated for phase-ground, plain for phase-phase) for every impedance method. The pop-up adds the chosen impedance method's value on its own line ("Impedance method"); the R-X diagram still uses the chosen method (sheet SN 29.24).
- Harmonic View table: turned on screen too (one row per quantity, one column per signal and cursor, as in print) with taller rows (sheet SN 25.5c).
- Frequency and ROCOF value tables: rows grow with the chart, so the table is as tall as the chart, also while its height is dragged (no 1.5× limit), and no units in the table (Max / Min and Inst; the chart title has the unit, so small ROCOF values are no longer shown in mHz/s) (sheet SN 51.5, 51.9).

### Fixed
- Autoreclose dead time from the analog signals: a line voltage (or current) that comes back within 100 ms of the line going dead is no longer taken as the reclosure; the search goes on for the real one (sheet SN 47.12).

## [1.41.0] - 2026-12-14

### Added
- Sum CT currents (double breaker), Tools menu (sheet SN 29.28): two 3-phase CT groups are added phase by phase in primary amperes into a new line-current group named by the user (channels name A, B, C, CT ratio = the higher of the two). The input groups are hidden (Views & Visibility shows them again) and Fault Analysis takes the new line current. Help section added.
- Autoreclose dead time from the analog signals (sheet SN 47.12): when there are no 79 / breaker signals, or no breaker-open time, the dead time is taken from the line voltage disappearing (under 20 % of pre-fault) or the line current stopping, to the voltage (over 80 %) or current coming back, with the exact edges from the samples. A fault current again after reclosing is reported as unsuccessful. Shown in the headsup and the event report.

### Changed
- Frequency and ROCOF charts are taller (300 px, was 200 px), and a height you drag is kept when the charts are rebuilt, e.g. when the ROCOF window is changed (sheet SN 51.5, 51.8).
- Harmonic View table: larger text and spacing on screen; in print it is turned (one row per quantity, one column per signal) at 8 pt instead of a 6.5 pt wide table (sheet SN 25.5c).

### Fixed
- Long-line reactance and long-line Takagi ignored the parallel-line mutual coupling, so with a parallel line in service they read up to 22 km long on a 100 km line even with compensation on. They now use the parallel line IN like the lumped methods (found by the SN 29.26 test matrix; now within 0.2 km).
- Two-ended, unsynchronised (Novosel / Girgis): for faults far from the middle (e.g. 80-99 % of the line) it could keep the wrong one of the two distances that fit the magnitude equation (errors up to 76 km on a 100 km line) and Best could pick it. The distance kept is now the one whose angle between the records matches the pre-fault load flow; all such test cases are now within 0.01 km.
- Two-ended: when the remote end saw too small a change to find its own fault window (weak end, fault resistance), the location stopped with "The two fault windows do not overlap". Its phasors are now taken at the local fault times from its whole record, with a note.
- Two-ended fault loop with both-end I2: the phase-ground loop now includes the parallel line IN when mutual compensation is on.
- Printed tables: borders did not join at the corners (rounded corners and the Sequence of Events frame drew a second border). In print, tables now have square corners and one border (sheet SN 34.3).

## [1.40.0] - 2026-12-14

### Added
- Travelling Wave (Bewley lattice) section after the Fault Location (sheet SN 53). Distance along the line across, time after the fault downwards: the waves leaving the fault both ways, their reflections at both buses and their splitting at the fault (reflected and passed on), with the arrivals at each bus marked and listed (time, time from the first wave, path). *Single-ended*: d = v (t2 − t1) / 2, or L − v (t2 − t1) / 2 for a fault in the far half (the half is taken from the impedance result). *Double-ended*: d = (L + v (tL − tR)) / 2 from the first wave at each end, on one clock through the L / R sync. Shown only for records sampled at 20 kHz or more (Nahid: relay records at 1 to 10 kHz are too slow for travelling waves, so the section is not built for them). Drawn automatically from the travelling waves (Clarke alpha current fronts against the pre-fault noise); if no front is found, from the two-ended impedance result or the Fault Analysis distance. Controls: mode, distance (Auto or typed), wave velocity (default 294 km/ms) and time span (2 to 8 line transit times); hide icon; View menu, View presets, print options and Help (? on the section).
- Frequency and ROCOF charts: taller (200 px), no C/A switch, the value table shows only the instantaneous value at C1 / C2 plus the record's maximum and minimum with their times. The ROCOF window list moved from the header onto each ROCOF chart. Frequency and ROCOF traces are no longer offered in the Phasor and Harmonic View.

### Changed
- Phase-phase RMD resistance: RF now follows the Impedance Calculator (IF = 3 (I2a − I2b), turned by the PP compensation angle, full RF added; was RF / 2 with IF = I2a − I2b). Matches the Excel example exactly (ZAB 14.658 + j22.042 Ω) (sheet SN 29).
- Fault location no longer depends on the impedance method: the distance, the main loop and the automatic fault time always use the k0-compensated loop, so k0, kr-kx, RMD and SARC change only the impedance shown (sheet SN 29.24).
- Fault headsup and report: the Autoreclose line is shown only when the autoreclose started or a reclosing happened (no more "not started").
- Tables (Signal Timing, Sequence of Events, Fault Location, Impedance, transformer): cell borders drawn once, so the lines meet cleanly at the corners and edges.

### Fixed
- Negative-sequence Takagi gave a wrong distance for a three-phase fault (no negative-sequence current); plain Takagi is now used for it, with a warning.

## [1.39.2] - 2026-12-13

### Added
- CFG / DAT saved as .txt: the iPhone Files app, mail and chat apps sometimes save the record files as .txt (rec.cfg.txt, rec.txt) or with no extension. Such files are now recognised by their contents (CFG: the channel count line; CFF: its section markers; DAT: the file left over next to the CFG, or ASCII sample lines) and opened as the record. A file that is neither still gives the "not a COMTRADE record" message.

### Fixed
- CFF files with the 2013 section header "--- file type: DAT ASCII ---" or "--- file type: DAT BINARY: n ---" (the standard form, and what the app's own CFF export writes) were refused as "Invalid CFF file format". They now open.

## [1.39.1] - 2026-12-13

### Fixed
- Chart height could not be changed on phones and tablets: the drag handle under each chart only answered a mouse. It now works with touch too, and on phones it shows as a grey grip at the bottom right of each chart (drag up or down). Mouse behaviour on desktop is unchanged. Help and README updated.

## [1.39.0] - 2026-12-13

### Added
- Install as an app on Android, iPhone / iPad and desktop (Progressive Web App): web app manifest, app icons (including the iPhone home-screen icon and an Android adaptive icon), full-screen launch from the home screen, dark status bar. *Help → Install as app* asks to install where the browser allows it (Chrome, Edge, Samsung Internet) and otherwise opens the steps in the guide (Safari: Share → Add to Home Screen).
- Offline use: a service worker keeps the page and its chart, zoom and Excel libraries on the device, so the installed app opens and reads records with no connection. The page is always fetched from the network first when online, so a new upload shows straight away.
- Installed desktop app: a .cfg / .dat / .cff opened with the app is loaded straight away.
- Help: new *Phones & tablets* section (install, offline, opening files on iPhone and Android, touch, where saved files go). README: new section 16, Phones and tablets.

### Fixed
- iPhone and Android greyed out the .cfg, .dat and .cff files in the file picker (phones do not know these types). On phones the picker now lists every file and the app checks the names; the RIO zone picker does the same.
- Picking a file that is not a record (or a .zip) did nothing; it now says why (and to unzip a .zip first).
- On phones the page could become wider than the screen after a record was opened (the Fault Location loop table and the transformer table pushed it out), so the whole page shrank or scrolled sideways. These tables now scroll sideways inside their card. R-X tables wider than a small phone no longer lose their left edge.
- iPhone Safari zoomed the page when an input box got focus; it no longer does (pinch zoom still works).
- Content kept clear of the notch, rounded corners and home bar (safe areas), also with the phone in landscape; pop-ups and menus are sized to the visible screen (dynamic viewport height) instead of the area under the browser bars; text keeps its size when the phone is turned.
- Records kept in the browser for refresh and Recent records are marked as persistent storage on phones, so the phone is less likely to clear them.

## [1.38.0] - 2026-12-12

### Added
- Transformer analysis (SN 46, 48, 49): a Record type switch (Line / Transformer) at the top of Fault Analysis, guessed when the record opens (channel names, or current groups without a voltage group) and kept per tab. For a transformer record the Fault Location section gives way to a Transformer Analysis section: harmonic trend chart (2nd, 5th harmonic and DC offset of each phase in % of the fundamental over the whole record, with the level lines), verdicts and a per-phase table. Checks per current group: inrush (2nd harmonic above its level for 3 cycles with energisation from zero or no voltage dip; phase, peak 2nd harmonic, time for the current to halve), over-excitation (5th harmonic above its level for 5 cycles), fault, and possible CT saturation. Levels (2nd 15 %, 5th 30 %, distortion 20 %) set in Fault Analysis. "C1 here" puts C1 at a verdict and opens the Harmonic View. The differential and restraint values are not recalculated (they come with the relay record).
- CT saturation check for line records too (SN 48): a faulted phase whose distortion (harmonics 2 to 7) passes its level from half a cycle after inception is reported in the headsup and under the Fault Analysis results.
- Fault headsup for transformer records: the transformer verdicts, energisation or inception time and the protection times.
- Autoreclose in the headsup (SN 47.10): dead time from breaker open to the close command, and successful / unsuccessful (79 signals, or a trip after reclosing).
- Record information (SN 51), File menu or Ctrl+I: station, device, COMTRADE version and format, trigger and first-sample time, duration, frequency, sampling, channels, primary or secondary values, CT and VT ratios, and the analog channel list.
- ROCOF (SN 51): a ROCOF trace (Hz/s) for the AFC frequency when AFC follows a signal, and for each frequency (Hz) channel of the record; ROCOF Win in the header sets the window in power cycles (1 to 50, default 5).
- Menu bar additions (SN 45.7): Recent records in File (last 8 records kept in the browser, reopened with one click), View presets (Fault study, Timing, Show everything), a Report menu (event report as an HTML file with record information, headsup, fault analysis, chart pictures and SOE; print; copy the headsup), keyboard shortcuts shown in the menus (Ctrl+O, Ctrl+S, Ctrl+P, Ctrl+I, F1, F2, F8, F9), and Analysis, Transformer analysis.
- About as a pop-up in the Help menu (SN 45.4).

### Changed
- Fault headsup (SN 47): record name and "type detected" line removed; inception as time of day and ms from the trigger; relay trip, CB opening and fault clearing each on their own line; faulty loop shown instead of the loop impedance; the line-parameter note removed; Fault headsup is a View menu entry with a tick (F8). The Fault Analysis button is kept as it was.
- View menu (SN 45.5): switching a section off takes it off the page completely (header too); it stays off after a refresh and is switched on again from the menu.
- Print follows the page (SN 38.2, 45.6): the print dialog ticks match the sections on the page, and changing a tick there shows or takes off that section on the page.
- Menu design (SN 45.2): every menu item shows the icon of its toolbar button in the same colour (other actions a plain outline icon), so the menu and the toolbar read alike.
- Impedance method names (SN 29.9g): phase-phase Traditional Method / Reactance Method (RMD); phase-ground Traditional Method (k0) / Classical Method (kr-kx) / Reactance Method (RMD) / Separate RF Method (SARC). Help describes each.
- RMD phase-phase R (SN 29): R = X·cot φ + RF/2, RF = Im(V·(Z1·I)*) / Im(IF·(Z1·I)*) with IF = I2a − I2b, as the phase-ground loops (half RF because the loop sees half the resistance between the phases). Fault Analysis and Impedance Analysis agree.
- R-X Fit (SN 30.21): the ±100 Ω limit widens to take in the whole of the zones shown, so Fit always shows the full zone boundary.
- Zones icon (SN 44): R-X axes with two nested quadrilateral zones.
- Help updated (menus, shortcuts, record information, ROCOF, headsup, Transformer Analysis, method names, PP RMD).

### Fixed
- Two-ended location came back after Home when only the local record was opened (SN 50): Home now also clears both ends' stored values, and the two-ended calculation needs both records open.

## [1.37.0] - 2026-12-11

### Added
- Menu bar above the toolbar (sheet SN 45): File (open, save configuration, export, print, close), View (show or hide Phasor, Harmonic, Impedance, Fault Location, Digital, Signal Timing, SOE with a tick when shown; signals and groups; reset zoom; theme), Tools (group, transformed, scaled and math traces, sequence components, trigger time, box zoom), Analysis (Fault Analysis, fault summary, zone characteristics, remote record, L/R synchronisation; transformer fault analysis shown as planned) and Help (user guide, calculations, About). Each item runs the same action as its toolbar button; items that need a record are greyed out until one is open. Sticky on desktop; the toolbar, Time Line and pop-ups sit below it.
- L/R synchronisation button (SN 42): disabled until both records are open; green for automatic sync (fault inception or timestamps), amber for a manual offset; a short status pop-up shows the mode and offset whenever the synchronisation result changes.
- Fault summary times (SN 47): relay time (inception to trip signal), CB time (trip to breaker-open signal, or to the end of the fault current, marked *) and fault clearing time in one line; signal names in the tooltips.
- Print layout (SN 25.5): each analog chart prints full width with its value tables side by side underneath; a three-phase group chart gets a page of its own and single-signal charts go two to a page.

### Changed
- RMD phase-ground R (SN 29.9e): R = X·cot φ + RF, with RF = Im(V·(Z1·I)*) / Im(3I2·(Z1·I)*) (I = compensated loop current, fault current always 3I2 as SIGRA). Matches the Impedance Calculator / SIGRA reactance-method values exactly (11.215 + j4.354 Ω on its AN example). Fault Analysis and Impedance Analysis give the same values. Phase-phase RMD R is unchanged (X·cot φ).
- Distance to fault no longer changes with the impedance method (SN 29.24): reactance and impedance-magnitude location, the main loop and the automatic fault time use the compensated loop (k0, or kr/kx when chosen); RMD and SARC change only the impedance shown.
- Mutual coupling (SN 29.22): no more warnings when mutual compensation is on without R0M/X0M, or with a long-line method; the compensation is simply not applied where it does not exist.
- Line parameters panel (SN 29.23) and zone builder settings (SN 30.20): the P/S switch looks like the one in the header, and the switch and icons sit at the right of the panel title.
- Icons in place of button texts (SN 30.20, 32.8, 44): Zones, Settings (gear), Fit and both Table buttons.
- Import and export icons (SN 40): export is the up arrow and import the down arrow everywhere (RIO import/export, Export COMTRADE, SOE export to Excel, line parameters).
- Fault Location C1 / C2 buttons (SN 32.9, 36.8) are shared by the L and R tabs, and the Remote column shows the other end's pre-fault and fault phasors at the same instants (each end keeps a coarse whole-record phasor series for this).
- Help updated for all of the above.

## [1.36.0] - 2026-12-11

### Added
- Automatic fault summary: a card at the top right when a record is opened (not on a refresh or a tab switch). It shows the fault type, inception, clearing and duration, the largest fault current (and IN for ground faults) with the load current, the faulted phase voltage as % of pre-fault, the loop impedance, the distance and Rf estimate once line parameters are entered, and the first trip and breaker-open digital signals (by channel name) timed from inception. Buttons: Fault Analysis (full results) and Copy (as text); × closes it. Not printed.
- Tooltips on the controls that had none: header settings, trace colour and group name, Phasor / Harmonic / Impedance Show chips, harmonic window, every field and button of the Group, Transform, Scale, Math, Sequence, Trigger, Print, Export, Home, Fault Analysis, Zone builder and synchronisation pop-ups (radio and check box labels show the same tip).
- Help: Getting started describes the fault summary.
- About footer at the bottom of the page: version number, release date, Author: Rajnarayan Karmaker, Contributors: Muhammad Nahid Hasan, Muhazzab Al-Amin. The version and date are set in APP_VERSION / APP_RELEASE in index.html. On phones it sits above the cursor bar; not printed.

## [1.35.1] - 2026-12-11

### Fixed
- Fault Analysis, Line parameters: the import and export icons are swapped (import now shows the down arrow, export the up arrow), as Nahid asked.

## [1.35.0] - 2026-12-11

### Added
- Help and user guide inside the app. A **?** button in the header opens the whole guide; a small **?** beside the title of each major panel opens the guide at that panel's part: the first analog chart (charts, cursors and value tables), Time Line, Phasor View, Harmonic View, Impedance Analysis, Fault Location, Digital Event Chart, Signal Timing, Sequence of Events, and the pop-ups (Group Signals, Transform, Scale, Math, Sequence Components, Views & Visibility, Adjust Trigger Time, Print, Export, Zone Characteristics, Local / Remote synchronisation, Fault Analysis with one ? on each of its panels).
- The guide has a table of contents that follows the reading position and covers every header setting and tool button, mouse and touch controls, and the main calculations: RMS and DFT phasors, causal and centred windows, frequency tracking, reference angle, sequence components, harmonics and THD, phase-phase and phase-ground loop impedance with k0, kr/kx and mutual compensation, RMD, SARC, fault inception, clearing and type detection, the single-ended location methods (reactance, impedance, Takagi, modified and negative-sequence Takagi, long line), fault resistance estimate, zone builder and RIO import, and the two-ended methods with the best pick.
- Escape or × closes the guide (it opens over any other pop-up). The ? icons are not printed.

## [1.34.0] - 2026-12-10

### Added
- Fault Analysis and Impedance Analysis: SARC impedance for phase-ground loops (Impedance, phase-ground list). The k0 loop impedance is split into the line part on the line angle (R = X·R1/X1) and the remaining resistance, which is referred to the phase current by |I_comp / I_phase|. It is a real factor, so X (and the reactance distance) stays the same as the k0 loop, and the compensated current includes the parallel line term while mutual compensation is active. Checked against Nahid's Impedance Calculator v3 with these two corrections.

## [1.33.0] - 2026-12-10

### Added
- Two-ended location: three more methods. Synchronised negative sequence (SEL type, complex, least squares), unsynchronised zero sequence (magnitudes, ground faults), and synchronised fault loop with the fault current from both ends (I2L + I2R, Takagi type). The best result is picked automatically: on the line, steadiest over the fault window and closest to the other methods; the zero-sequence method and, when B1 is set, the lumped methods get a small handicap. The Fault Location section shows only one method, chosen from a drop-down that defaults to the best result (kept on refresh and shared by both tabs); the Fault Analysis pop-up still lists all of them, with the best marked ★ (sheet 29.21).
- R with no remote record now shows a home view for the R tab ("Remote End (R): Drop Files Here"): drop or browse the remote CFG and DAT, or press L to go back. The local record is kept as it is (sheet 36.1).

### Changed
- Fault Location tables: "(rms)" removed from the titles, headers capitalised, Local always in the first column and Remote in the second whichever tab is open, the remote end's parallel line IN shown, line parameters with 3 decimals, voltage and current magnitudes with 3 decimals (angles 2, compensation factors 4) (sheet 32).
- Time Line list: offers only the signals whose charts are shown, in the chart order (sheet 31.4).
- Time axes: only the regular ticks are labelled (no labels at the zoom edges), with no decimals unless the tick step needs them, also after the two records are synchronised (sheet 36.6).
- Print options are listed in the order of the canvases on the page (sheet 38).

## [1.32.0] - 2026-12-09

### Added
- Print: Phasor View, Harmonic View, Impedance Analysis and Fault Location can each be left out of the printed report (sheet 38). A section is listed only when the record has it.

### Changed
- When a canvas is hidden (crossed-eye icon or fold), its other header buttons are hidden too; they come back with it (sheet 27/28, 30.19).
- Visibility chips on Phasor and Harmonic View light up for the signals shown, "All" only while every one is shown, and the chips and the Time Line list follow the chart order (sheet 27/28).
- Digital events are no longer in the Visibility list (sheet 37); the digital chart is hidden with its own fold icon.

## [1.31.0] - 2026-12-09

### Changed
- R-X plots, mouse: left-drag zooms to a box, right-drag pans, double-click fits (as the Fit button). The double-click-then-drag box is gone. The wheel still scrolls the page, axis drag still zooms one axis, touch still pans and pinches (sheet 30.15).
- Zone builder: zone names are shown without "(set)", "(below R)" removed, the "Show on R-X" switch removed (zones are always shown), Load angle greyed out while Load R is empty, units no longer overlap their fields (sheet 29.17, 30.17).
- The load characteristic (load R at ±load angle, both sides) is drawn as a dotted line whenever Load R is set, also where it does not cut a zone (sheet 30.17d/e).
- Impedance Analysis header: one trash icon removes the imported RIO zones and hides the zone builder zones (opening Zones shows them again); a new export icon saves the zones shown as a RIO file (zone builder zones, or the imported file as read) (sheet 30.17g/h, 30.18).

## [1.30.0] - 2026-12-09

### Added
- Fault Analysis: RMD impedance for phase-ground with a choice of reference (I2 or I0), and an extra angle for phase-phase and phase-ground RMD; Impedance Analysis uses the same settings, so both give the same loop impedance (sheet 29.9).
- Line parameters export and import as a JSON file (icons in the Line parameters header) (sheet 29.18).
- When the fault type cannot be decided automatically, the result shows a fault type list to choose it (sheet 29.19).
- Fault Location tables, in the order Line parameter summary, Residual compensation, Pre-fault phasors, Fault phasors. With both tabs open, the phasor tables show the other end beside this end, at the same instant through the sync offset (sheet 32).
- Sync: automatic mode now aligns the fault inception of the same phase at both ends (the phase that changes first at the local end), falling back to the CFG timestamps; "Timestamps" and "Manual" are separate choices (sheet 36).

### Changed
- Settings that depend on another one are greyed out while it is off (mutual compensation without a parallel IN, RMD fields while RMD is not chosen) (sheet 29.17).
- Numbers typed as ".5" are shown as "0.5" in every number field (sheet 29.16).
- The Fault Analysis pop-up no longer repeats the residual and phasor tables; they are in the Fault Location section.

## [1.29.0] - 2026-12-09

### Added
- Fault Analysis / Fault Location: Two-ended location table, shown when both the local and remote records are open (sheet 29.9c, 36). Distances are from the local end, from the remote end, in %, and as a range over the overlap of both fault windows. Methods:
  - Synchronised (positive sequence): both ends at the same instant through the sync offset. Uses the distributed line model when B1 is set.
  - Unsynchronised (Novosel / Girgis): magnitudes only, so a clock error between the ends drops out. Also distributed with B1.
  - Negative-sequence (magnitudes): uses the source impedances seen at each end. Not affected by load, zero-sequence mutual coupling or sync error, but not available for three-phase faults.
- Each end keeps a summary of its own Fault Analysis (primary phasors over its fault window, fault time and type), so every end uses its own signals and timing while the line parameters are shared (sheet 29.15). A warning shows when the ends see different fault types or when the fault windows do not overlap.

## [1.28.0] - 2026-12-09

### Added
- Tabbed View (sheet 36): L and R buttons in the header for the local and remote record.
  - R with no remote record opens the file picker, and the record goes into the R tab. Each tab keeps its own record and view settings (groups, charts, sections, Fault Analysis signals and timing), every feature works the same on both, and both are kept on refresh. Home clears both.
  - Switching tabs keeps C1, C2 and the zoom at the same instant, through the sync offset. The Fault Analysis line parameters are shared.
- Sync (⇄ beside L/R): automatic mode uses the CFG trigger timestamps. It falls back to aligning the fault inception when the timestamps put the two inceptions more than 5 ms apart. Manual mode takes an offset in ms (arrow keys nudge it by 0.1 ms, Shift by 1 ms).

### Fixed
- Opening a new CFG + DAT pair while a record is open no longer risks reading the new CFG with the old DAT.

## [1.27.0] - 2026-12-09

### Added
- Fault Analysis location methods (phase-phase and phase-ground lists):
  - Negative-sequence Takagi (I2): Takagi with the negative-sequence part of the loop current as the reference. Not affected by load flow.
  - Long-line reactance and Long-line Takagi: distributed line model with the line charging B1 and B0. Sequence voltages and currents are carried along the line, and the fault is where the loop voltage is in phase with the polarising current. On a synthetic 300 km line, the error at 120 and 200 km falls from 0.35 to 3.3 km to under 0.01 km. Without B1, the line is taken as lumped, and mutual coupling is not modelled in these methods.

## [1.26.0] - 2026-12-08

### Added
- Impedance Analysis: C1 and C2 buttons in the header choose which cursor points and tables are shown on both R-X plots. Both are on by default, one always stays on, and the choice is kept on refresh (sheet 30.1).

## [1.25.0] - 2026-12-08

### Added
- Fault Location section: four tables under the loop table: Residual compensation, Fault phasors, Pre-fault phasors and Line parameter summary (sheet 32).
- Hide icon (crossed eye, open eye to show again) on the Digital Event Chart, Signal Timing and Sequence of Events. Each folds to its header, is not printed while hidden, and is kept on refresh (sheet 33-35).

### Changed
- Digital Event Chart: the hide icon now hides only the chart; Signal Timing and Sequence of Events stay (sheet 33). Show All Digital Events & SOE in the visibility menu works as before.
- Time Line: stays pinned to the end of the Digital Event Chart. When hidden it is no longer pinned and sits in its place after the analog charts (sheet 31).

## [1.24.0] - 2026-12-08

### Added
- Impedance Analysis: Zones button with a zone builder for quadrilateral positive-sequence zones on both R-X plots (sheet 30.17). Each zone has direction, reach in % of the line impedance (from the Fault Analysis line parameters), characteristic angle (default line angle), right resistive reach for PP and PG (left side is half), and top-line tilt. Shared settings: 4th quadrant angle (default 15°), 2nd quadrant angle (default 115°), load R and load angle (load cut-out), and primary or secondary ohms. Defaults: Z1 80 % F, Z2 120 % F, Z3 200 % F, Z4 20 % R. Kept on refresh.
- Zone builder: Export RIO writes the zones as an OMICRON RIO file (LL and LN shapes), which the RIO import reads back (sheet 30.18).

### Changed
- Impedance Analysis: dragging on the R axis zooms R only, and dragging on the X axis zooms X only. Fit brings back the equal R and X scale (sheet 30.15).

## [1.23.0] - 2026-12-08

### Added
- Fault Analysis: RMD impedance (reactance method with fault-angle correction) for phase-phase (I2) and phase-ground (I2 or I0) loops. The loop impedance is taken on the line angle so the fault resistance drops out, and Rf est. still uses the measured loop. Impedance Analysis plots follow the same choice (sheet 29.9b).
- Parallel Line Effect: switch to invert the parallel line IN (sheet 29.14).
- Impedance Analysis: phase-ground loops use the mutual compensation (k0M or krM/kxM with the parallel line IN) while the Fault Analysis mutual switch is on and the IN ratio gate passes, the same as in Fault Analysis (sheet 29.9d).

### Changed
- Auto fault type: ground faults now use the I0 and I2 change (sector check with the phase current changes). This fixes two-phase-to-ground faults with high fault resistance that were read as phase-phase. 40 of 40 synthetic cases (all 10 types, 0 to 50 Ω) are correct, up from 37 (sheet 29.6).
- "Modified Takagi" no longer says "ground faults". "Impedance, phase-ground" fits on one line (sheet 29.12, 29.13).

### Fixed
- Fault Analysis pop-up no longer changes size when the mutual compensation switch is toggled (sheet 29.11).

## [1.22.0] - 2026-12-08

### Added
- Phasor View: crossed-eye hide icon on the section and on each phasor diagram (sheet 27.6).
- Harmonic View: C1 and C2 buttons again. C1 is on by default, C2 can be on alone or with C1, and one always stays on (sheet 28.1).

## [1.21.3] - 2026-12-07

### Added
- Time Line: hide icon (crossed eye) beside the signal drop-down. It folds the chart away and leaves the slim pinned header, and the eye icon shows it again. Kept on refresh.

## [1.21.2] - 2026-12-07

### Fixed
- Impedance Analysis: zone lines no longer disappear at strong zoom. Lines are clipped to the visible area before drawing, because the 10 kΩ ends of open shapes became pixel positions the canvas would not draw.

### Changed
- Impedance Analysis: Fit (and the automatic range) is centred on R = 0, X = 0 and is wide enough for everything shown.

## [1.21.1] - 2026-12-07

### Fixed
- Impedance Analysis zoom: after a normal double-click, the next drag (within 3 s) draws the zoom box. Keeping the second click pressed and dragging also still works.

### Added
- Impedance Analysis: drag on the R or X axis to zoom (right / up zooms in, left / down zooms out). R and X zoom together, so the scale stays equal, and a hint shows on hover.

## [1.21.0] - 2026-12-07

### Added
- Axis zoom on the time charts (desktop mouse): hovering the time axis or the value axis shows a hint, and dragging there zooms that axis only.
  - Time axis: drag right to zoom in, left to zoom out. All charts follow.
  - Value axis: drag up to zoom in, down to zoom out. Only that chart changes.
  - A double-click on the axis resets it.
- Impedance Analysis: double-click and drag on an R-X plot to zoom to a box (R and X keep the same scale). The Fit button (icon) puts the automatic range back.
- Impedance Analysis: a RIO file dropped on the page is imported. The import dialog opens in the folder of the open record where the browser allows it (Chrome, Edge).
- Impedance Analysis: hide icon on each R-X chart, next to its Table button.

### Changed
- Impedance Analysis: import and remove RIO are icon buttons, and the file name is shown in their tooltips instead of the header and the notes.
- Impedance Analysis: the V / I lists and the k0 fields are removed. The voltage and current groups and the residual compensation (k0, or kr/kx when chosen) come from Fault Analysis (Line Signals, line parameters and the phase-ground impedance choice). With no line parameters the ground loops use V / I.
- Impedance Analysis: the section Hide button is an icon.
- Impedance Analysis: a legend entry switches off everything with that name: a loop together with its C1/C2 points, or a zone with all its parts (for example both sides of LOAD). Switched-off entries are left out of Fit and are kept on refresh.
- Impedance Analysis: the mouse wheel scrolls the page instead of zooming (pinch zoom stays on touch screens).
- Impedance Analysis: the k0 and Zones notes under the tables are removed.

### Fixed
- Impedance Analysis: the R-X range is written to the chart's live options, so a box zoom (and Fit after zoom or pan) always applies.

## [1.20.0] - 2026-12-07

### Added
- Fault Location section on the main page, after Impedance Analysis: fault type, distance, distance range, loop impedance, fault timing (inception, clearing, duration, fault and pre-fault times, mutual status), a chart of the distance over the fault window with the fault time marked, and the loop table. Buttons: C1 takes the pre-fault time from cursor C1, C2 takes the fault time from cursor C2 (both off by default: automatic timing), Settings opens the Fault Analysis pop-up, and a hide icon.
- Fault timing: inception and clearing are found from the currents. Auto fault time is the steadiest part of the fault window, and auto pre-fault is one cycle before inception. Distance range = 10th to 90th percentile of the distance over the fault window.
- Fault Analysis: Parallel Line Effect panel with the parallel line IN, a mutual compensation switch, and a minimum IN / IN parallel ratio (80 % by default). Compensation is blocked automatically when the actual ratio is below the setting.

### Changed
- Fault Analysis pop-up is regrouped into Line Signals, Fault Timing (fault type, fault at Auto/C1/C2, new pre-fault at Auto/record start/C1/C2), Parallel Line Effect, Algorithms and Line parameters.
- Fault Analysis results are live: they follow every input, selection and cursor move. The Calculate button is removed.
- Fault Analysis: the phase-ground impedance list keeps k0 and kr/kx only. Uncompensated and the parallel-line entries are removed, since the Parallel Line Effect panel now controls the mutual compensation.
- Auto fault type uses the superimposed phase-to-phase current changes and the residual current change, with the zero-sequence voltage as a check. Tested correct on AG, BC, BCG, ABC, CG with 10 Ω Rf, and CA synthetic faults, and on the Haripur AB record.

### Fixed
- Fault Analysis: clicking a row label no longer opens its drop-down list; only a click on the list does.

## [1.19.1] - 2026-12-07

### Changed
- Harmonic View: the Table button sits on the title row beside the hide icon, both the same height.
- Harmonic View: works at C1 only; the C1/C2 buttons, the Cursor column and the C1 labels are removed.

## [1.19.0] - 2026-12-07

### Added
- Harmonic View: a hide icon (crossed eye) on each bar chart takes that chart out of the Show selection; the Show buttons bring it back.
- Harmonic View: each bar chart's height can be dragged at its bottom edge (kept on refresh).

### Changed
- Harmonic View: the Table button shows the table in its own space under the bar chart instead of over it (kept on refresh). Rows and columns are swapped: one row per signal and cursor, columns Fund, DC %, THD %, I2/I1 %, Fund %, H2 % ... (scrolls sideways when wide). Print shows it under the bars too.
- Harmonic View: the section Hide/Show button is a crossed-eye / eye icon.

### Fixed
- Harmonic View on phones: the bar charts use their full 230 px height (they were shrinking to 150 px).

## [1.18.1] - 2026-12-07

### Changed
- Impedance Analysis: the C1 and C2 tables sit side by side under each plot, and both cursors are always marked on the R-X plots; the C1/C2 buttons are removed.

## [1.18.0] - 2026-12-07

### Added
- Time Line: one shared time chart after the analog charts, with the C1 and C2 cursors. It stays pinned at the top of the window while the Phasor, Harmonic and Impedance sections scroll by, and scrolls away at the digital chart. Click, drag, zoom and pan work as on the analog charts. A drop-down picks the signal or group shown (kept on refresh).

### Changed
- Phasor View and Harmonic View cards no longer have their own time line; the shared Time Line replaces them (it is not printed).
- Impedance Analysis: the C1 slider is removed; C1 and C2 are set on the Time Line (C1/C2 buttons still choose which points and table rows are shown).

## [1.17.1] - 2026-12-07

### Changed
- Impedance Analysis: the C1 slider now sits above both the Phase-Phase and the Phase-Ground plot (they move together).
- Impedance Analysis: the R-X plots are limited to ±100 Ω.
- Impedance Analysis: R and X always use the same Ω per pixel (after Fit, zoom, pan and resizing), so circles and angles are not squeezed.

## [1.17.0] - 2026-12-07

### Added
- Impedance Analysis: a C1 slider under the Show buttons moves C1 through the record (drag, or the arrow keys once it has focus); the R-X points, the tables and every other chart follow. The plots keep their range while sliding; Fit returns to the automatic range.

### Changed
- Impedance Analysis: the R-X plots are limited to ±300 Ω (automatic range and zoom), and the value table sits in the middle under each plot.

## [1.16.0] - 2026-12-06

### Added
- Fault Analysis button (red, lightning icon) in the header opens a pop-up for one-ended fault location at C1 (or C2):
  - Signals: three-phase line voltage and line current groups, and an optional parallel-line neutral current channel.
  - Line parameters per km (length; R1, X1, B1; R0, X0, B0; mutual R0M, X0M), entered in primary or secondary ohms and converted with the VT/CT ratio of the chosen channels to the ohms shown by the P/S switch. B is stored for later use.
  - Fault type: Auto (from the superimposed phase currents and the residual current against the first full cycle of the record) or chosen from AG ... ABC.
  - Location algorithms (phase-phase and phase-ground lists): reactance, impedance magnitude, Takagi, modified Takagi (ground faults).
  - Impedance algorithms for phase-ground loops: uncompensated, k0, k0 + k0M (parallel line), kr/kx (RE/RL, XE/XL), kr/kx + krM/kxM.
  - Calculate shows the fault type, distance (km and % of the line, flagged when outside the line), loop impedance, a table of every faulted loop (R, X, Z, distance, estimated fault resistance), the residual compensation factors k0, k0M, kr, kx, krM, kxM worked out from the line parameters, and the phase currents and voltages at the fault.
  - The settings are kept after a refresh and in a saved configuration.

## [1.15.1] - 2026-12-06

### Fixed
- RIO import, checked against a SIPROTEC 5 (7SA87) RIO file: zones with AUTOCLOSE NO (such as load encroachment) are drawn as open shapes running off the plot instead of being closed back to the origin; TYPE NONTRIPPING zones are dashed and TRIPPING zones solid; labels without quotes are read.
- RIO zones are in secondary ohms (unless IMPPRIM YES). They are now converted to primary ohms with the VT and CT ratios from the file (VPRIM-LL / VNOM and IPRIM / INOM) when the P/S switch is on P, so they line up with the measured impedances.
- Zones with the same label (for example the two LOAD sectors) share one colour and one legend entry. Far ends of open zones are left out when fitting the plot.

## [1.15.0] - 2026-12-06

### Added
- Impedance Analysis: C1 and C2 buttons in the header choose which cursor points are marked on the R-X plots and listed in the tables. C1 is on by default; C2 alone or both can be chosen, and the last one on cannot be switched off.
- Impedance Analysis: an Import RIO button reads an OMICRON RIO file and draws its active distance zones on the R-X plots, phase-ground zones (FAULTLOOP LN) on the Phase-Ground plot, phase-phase zones (LL) on the Phase-Phase plot and the rest on both. Zone shapes from LINE, LINEP, ARC, ARCP, CIRCLE, MHO and LENS elements are drawn; trip zones solid, other zones dashed. The file name button removes the zones. The zones are kept after a refresh.
- Impedance Analysis: each diagram has a drag handle at its bottom to make it taller or shorter, and a Table button to show or hide its table (shown by default). Both are kept after a refresh.

### Changed
- Impedance Analysis: the time lines inside the cards are removed; the locus follows the time range shown on the analog charts.
- Impedance Analysis: the R-X plot uses the full width of the card, with the same ohms per pixel on both axes, and fits to the cursor points, the zones and the origin. Load in the resistive region is no longer squeezed.
- Impedance Analysis: the table lists C1 and C2 one under the other (a block of three loops per cursor) instead of side by side, and units are shown as Ω without pri/sec.

## [1.14.0] - 2026-12-06

### Added
- Phasor View: a drag handle under the two circles of each diagram makes them bigger or smaller (desktop). Each diagram keeps its own size after a refresh.
- Harmonic View: C1 and C2 buttons in the header choose which cursor the bars, THD line and table show. C1 is on by default; C2 alone or both can be chosen, and the last one on cannot be switched off. The choice is kept after a refresh.
- Harmonic View: a Table button on each card shows the harmonic table over the bar chart, inside the card (press again to hide it). The time line above stays usable while it is open, and the table updates as C1 and C2 are moved.

### Changed
- Phasor View: the magnitude and angle lines under each circle are centred.
- Harmonic View: the bar chart uses the full width of the card, and the THD of each signal is shown in a line above it. On screen the table is shown with the Table button; print still shows it beside the bars.

## [1.13.0] - 2026-12-06

### Added
- Impedance Analysis: a new section after Harmonic View with two cards, Phase-Phase (loops AB, BC, CA: Z = (Va − Vb) / (Ia − Ib)) and Phase-Ground (loops AG, BG, CG: Z = Va / (Ia + k0·IN), IN = IA + IB + IC). Each card has an R-X plot with the impedance locus of its three loops over the time range shown on its time line, C1 (circle) and C2 (diamond) points, and a table of Z, θ, R and X for each loop at C1 and C2. Impedances use the fundamental phasors from the FFT window, methodology and frequency source in the top bar, and are in primary or secondary ohms following the P/S switch.
- Impedance Analysis header: V and I selects pick the three-phase voltage and current groups (the first ones found by default); k0 magnitude and angle set the residual compensation for the phase-ground loops (default 0, which gives Z = V / I).
- The R-X plot zooms with the mouse wheel or pinch and pans by dragging; Fit returns it to the C1 and C2 points. Like the other analysis sections it has Show buttons, Hide/Show and its own time lines with C1/C2, and it prints. Its settings are kept after a refresh and in a saved configuration.

### Fixed
- Phasor View and Harmonic View: the Show selection is now also kept after a refresh.

## [1.12.0] - 2026-12-06

### Added
- Harmonic View: a new section after Phasor View. For each chart it shows a bar chart of DC and harmonics 2 to 31 as % of the fundamental at C1 (solid) and C2 (lighter), and a table with the fundamental value, DC %, THD %, I2/I1 %, Fund % (100%) and each harmonic % for C1 and C2. Harmonics are measured over a window of 1, 2, 4 or 10 cycles (Window select, default 2), using the same Relay (Causal) or Centred methodology as the rest of the page. Like Phasor View it has Show buttons, its own time line per chart with C1/C2 cursors, and it prints. The table header (signal names and C1/C2) stays in view while the table is scrolled. Calculated (complex) channels are left out. Angles of individual harmonics are not shown.
- Phasor View and Harmonic View: a Hide/Show button at the right of each section header folds the section down to its title. Hidden sections are skipped in print. The hidden state, the Show selection and the harmonic window are kept after a refresh and in a saved configuration.

## [1.11.0] - 2026-12-06

### Added
- Phasor View: a new section after the analog charts showing the fundamental phasors at C1 and C2, one diagram per row. Each diagram has a C1 circle and a C2 circle side by side, drawn to the same scale with rings at 50% and 100% of its largest phasor, and lists each phasor's magnitude and angle underneath. A three-phase group shows all three phasors in one circle; each single signal has its own. It follows the reference angle, matches the theme and prints.
- Phasor View: a row of Show buttons picks which signals or signal groups to display. Any number can be switched on at once; All shows every chart.
- Phasor View: each diagram has its own time line above it, like the analog charts, showing its signals with the C1 and C2 cursors. Cursors are set, dragged and zoomed there exactly as on the analog charts and stay in step with every other chart. Each circle is labelled with its cursor and time (for example C1 · 20.000 ms).
- Chart order: each analog and group chart has a grip (⠿) at the left of its header. Drag it up or down to put the charts in any order; the page scrolls when the grip is held near the top or bottom. The order is kept after a refresh, a settings change and in a saved configuration, and the Phasor View and print follow it. Phasor View, the digital chart, Signal Timing and Sequence of Events stay in their place below.

## [1.10.3] - 2026-12-04

### Added
- Value tables beside analog charts: a C1−C2 column. Instantaneous and RMS values are subtracted as numbers. The fundamental phasors are subtracted as vectors, so Fund Mag and Phase Ang show the size and angle of the difference phasor (for example 1.2 kA∠−118.65° − 12 kA∠−118.65° = 10.8 kA∠61.35°). For calculated (complex) channels, Mag and Angle are the vector difference and Real and Imag the differences of the parts. The angle shows -- when the difference is zero.
- Analog and digital charts: a permanent black dashed vertical line (light grey on the dark theme, so it stays visible) marks the trigger time (relative time 0). It stays in place on every chart, under the C1 and C2 cursors.
- Desktop: resting the mouse on the trigger line shows the absolute trigger time (date and time from the record) at the bottom of the line.

### Changed
- Reference angle: when an analog channel is chosen, every angle at both cursors is now measured from that channel's angle at C1. The reference channel shows 0° at C1, and at C2 it shows how far it has turned since C1. (Before, C2 angles were measured from the reference channel at C2.) Angles no longer show as -0.00°.
- Export COMTRADE: the exported files take the name of the loaded record (for example FAULT01.cfg and FAULT01.dat, or FAULT01.cff) instead of export.cfg / export.dat.
- Value tables: column widths rebalanced for four columns (Parameter a little narrower, the value columns equal).
- Print: the Digital Event Chart is no longer squeezed onto one page. Each page is filled with as many signals as fit (about 31), and only the rest go on to the next page, so a chart of up to about 31 signals prints on one page. Every page has its own time axis, cursors and trigger line, with names beside the middle of their traces. The pages are drawn as canvases, ready at once, so they are in place when the browser prints.
- Print: Signal Timing and Sequence of Events use smaller text (7.5 pt) with tighter rows and columns, so more rows fit on each page.

### Fixed
- Sequence of Events: the table's frame now ends after the C2 column instead of stretching across the whole width with an empty area.
- Print: a blank page no longer appears after the Digital Event Chart. Each digital page is now sized to fit the page.
- Dragging a chart taller: table rows (headings included) now grow with the chart's plot area and fill the extra room, instead of falling behind it. In a group, rows no longer push the chart taller than the drag. Each new drag no longer makes the chart jump 5 px.

## [1.10.2] - 2026-12-04

### Changed
- Desktop: the value shown when the mouse rests near a curve is now a small box with several lines. The time is on the first line, in larger bold text, followed by one line for each signal on the chart, with its colour, name, value and unit. That's two lines for a single-signal chart and four for a three-signal group. The signal closest to the mouse is highlighted and marked with a dot on its curve.

### Added
- Digital Event Chart: clicking a signal's name or its trace selects it. Its line is drawn thick and its name is bold and in its own colour. The other signals are unchanged. Clicking the selected name again, or clicking anywhere outside the chart, clears the selection. Clicking a name no longer moves a cursor.
- The selected digital signal is also highlighted and shown in bold in Signal Timing, and its first event is selected in Sequence of Events, as if that row had been clicked, so the relative times count from it. Clearing the selection clears both.

### Removed
- Desktop: the button that moved the digital signal names to the left. Names stay on the right, lined up with the analog charts, and resting the mouse on a name still shows it in full.

## [1.10.1] - 2026-12-03

### Fixed
- Value tables: the Parameter heading is now shaded like the C1 and C2 headings.
- Desktop: dragging a chart taller makes the rows of its value table taller too, in proportion, up to one and a half times their normal height. The chart itself can keep growing.
- A cursor can no longer be dragged or clicked outside the chart area. It stops at the edge of the visible time range, and never goes before the start or after the end of the record.

### Changed
- Desktop top bar: all controls are now the same height and sit on one line, and the setting boxes, buttons, T1, T2 and ΔT use the same font and text size.

### Added
- T1 and T2 in the top bar can be typed in: click the time, type a new one and press Enter (Escape cancels). The T1 and T2 times are shown in boxes. A time before the start or after the end of the record is set to the start or end.

## [1.10.0] - 2026-12-03

### Added
- Desktop: a names button on the Digital Event Chart switches the signal names between the right (lined up with the analog charts, long names shortened) and the left (full names). The choice is kept when the page is refreshed.
- Desktop: resting the mouse on a digital signal name shows the full name.

## [1.9.1] - 2026-12-03

### Fixed
- Phones held sideways now get the phone layout. Wider phones in landscape were getting the desktop layout before.
- On phones, an up or down swipe over a chart, including over the digital signal names, always scrolls the page and no longer pans the chart. Only a sideways swipe pans.

## [1.9.0] - 2026-12-03

### Changed
- Desktop: the Digital Event Chart shows signal names on the right, in the same column as the analog value tables, so its time axis lines up exactly with the analog charts above and the cursors and zoom window fall in the same place. Long names are shortened from the front to fit. Phones and printouts keep the names on the left.

## [1.8.2] - 2026-12-03

### Fixed
- Signal Timing and Sequence of Events now use the same text style: times, timestamps and signal names in the same fixed-width font at the same size, so the two tables match.

## [1.8.1] - 2026-12-03

### Fixed
- Print: each analog or group chart is now drawn to end level with the value tables beside it, and is sized for the printed page so its text stays readable. Rows whose tables are too tall for one page keep the previous layout.

## [1.8.0] - 2026-12-03

### Added
- Opens DAT files in the COMTRADE 2013 BINARY32 (32-bit) and FLOAT32 formats.
- Records with several sample rates, or timed only by the DAT timestamps, now get a correct time axis. They are shown on one even time grid at the highest rate.

### Fixed
- COMTRADE 1991 dates (mm/dd/yy) are read correctly, and 1991 exports write dates in that format.
- 2013 exports now include the time-zone and time-quality lines. The record's own values are kept when it has them.
- Channel, signal and group names from the file are shown as plain text and can no longer be read as HTML.

### Changed
- Changing a setting is much faster on large records. The file is decoded once instead of on every change, and the phasor calculation no longer slows down with longer windows (a 200,000-sample record went from about 12 s to under 0.5 s per change, with identical results).

## [1.7.1] - 2026-12-02

### Fixed
- Chart.js is now loaded at a fixed version (4.6.2) instead of "latest", so a future Chart.js release can't change or break the charts without warning.

## [1.7.0] - 2026-12-02

### Added
- Desktop: rest the mouse on an analog chart and the curve nearest to it shows its value, unit and time, with a dot on the curve.
- Desktop: setting, hovering on or dragging a time cursor shows its time in a label at the bottom of the cursor line.

## [1.6.0] - 2026-12-02

### Changed
- Desktop charts: left-click and drag zooms to the dragged area, and right-click and drag pans the charts. A plain left or right click still sets C1 or C2. To move a cursor by dragging, press on its line; the mouse pointer changes to a sideways arrow there.
- The Box Zoom button is no longer shown on desktop. Phones keep it, along with touch panning and pinch zoom.

## [1.5.0] - 2026-12-02

### Changed
- Value tables beside analog and complex charts are more compact: shorter rows, smaller text and shading on every second row, like the other tables.
- Table text and the C1/C2 headings use colours that stay readable in both dark and light themes.
- Numbers in the value tables and signal names in Signal Timing now match the size of the text around them.
- Sequence of Events: clicking a row highlights only that row, not every event with the same time.
- Phone view: value tables are hidden until you tap the table button on that chart, so the charts follow one after another.

### Added
- Signal Timing: a **Δt (ms)** column after each pair of event columns shows the time between the two events.

## [1.4.0] - 2026-12-02

### Added
- Vertical axis labels on analog and complex charts, chosen from the signal's unit, for example "Current (A/kA)" or "Voltage (V/kV)". When the type can't be identified, only the unit is shown in brackets.

### Changed
- Math traces: for `*` and `/`, the Result Unit field starts blank. If it is left empty, a pop-up asks for the unit instead of using "calc".
- Arrow keys and other editing keys now work normally in every text field.

## [1.3.0] - 2026-12-02

### Added
- Phone-friendly layout for screens up to 768px wide; the desktop view is unchanged.
  - Settings in a three-column grid, larger tool buttons, and an upload box and pop-ups that fit the screen.
  - Each chart sits above its values, with a bottom bar showing T1, T2 and ΔT and a C1/C2 switch for which cursor a tap moves.
  - Swipe up and down to scroll, swipe sideways to pan a chart, and pinch to zoom.

## [1.2.0] - 2026-12-01

### Fixed
- Printing no longer produces blank or nearly blank pages.
- 3-phase power used the wrong current for phase B.
- Math traces, groups and the reference angle now keep pointing at the right signals after signals are deleted.
- Sequence of Events absolute times could be off by one second.
- Export timestamps were wrong, and very long records could crash the export.
- Signal Timing and Sequence of Events now appear correctly after hiding and showing digital signals.
- A group can no longer contain the same signal twice.

## [1.1.0] - 2026-12-01

### Added
- The open record is kept when the browser page is refreshed. Closing and reopening the browser starts on the upload page.
- **Home** button (replaces Close Record) returns to the upload page, with a pop-up in the app's own style.
- **Save & Go Home** option in the Home pop-up.
- Escape closes any open pop-up.
- In Chrome and Edge, the save dialog opens in the folder the record came from.

## [1.0.0]

- The version before these changes.
