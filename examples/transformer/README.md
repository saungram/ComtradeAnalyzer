# Transformer test records

Simulated records for the Transformer Analysis, the inrush headsup and the CT saturation check. Each record has a known answer.
Open one with **File → Open** (the `.cfg` and `.dat` together). The record type is guessed as Transformer from the channel names.

| Record | What was simulated | Expected verdict |
| --- | --- | --- |
| `inrush` | Energisation at 0 ms, decay time constant 0.35 s | Inrush (energisation) |
| `inrush_slow` | Energisation, decay time constant 1.0 s, one phase without inrush | Inrush (energisation), slower decay |
| `inrush_hv_lv` | Energisation from the HV side, LV breaker open (two current groups) | Inrush on Side-1, nothing on Side-2 |
| `sympathetic` | Load before, then inrush added while the voltage stays | Inrush (not called a fault) |
| `overexcitation` | 1.25 pu voltage, 45 % 5th harmonic | Over-Excitation |
| `fault` | A-B fault for 100 ms, no DC offset | Fault current, 2nd harmonic below 15 % |
| `fault_dc` | The same fault with full DC offset | Fault current, not inrush and not saturation |
| `fault_ct_saturation` | A-B fault for 200 ms, the phase A CT saturates | Fault current and possible CT saturation of phase A (not inrush) |
| `load` | Load only | No inrush, over-excitation or fault found |

Records with both sides (132/33 kV, 50 MVA), for the Transformer Channels:

| Record | What was simulated | Expected |
| --- | --- | --- |
| `two_sides_through_fault` | Dyn11, 3-phase fault on the 33 kV network, both CTs point into the transformer | Transformer (channel names); fault current on both sides, 6.9 × rated; clock 11, all checks fit |
| `two_sides_internal_fault` | Clock 1, 3-phase fault fed from HV only | Transformer (channel names); fault current on Side-1 only |
| `two_sides_unnamed` | As the through fault, nothing in the names, LV groups first | Transformer (equal power at two voltage levels); Side-1 is Voltage 1 and Current 1 |
| `two_sides_one_vt` | As the through fault, 33 kV voltage only, nothing in the names | Transformer (current ratio and phase shift); the voltage has to be moved to Side-2 by hand |
| `two_sides_lv_phases_swapped` | Load only, LV phases B and C swapped | Channel Check: opposite phase order on Side-2 |
| `two_feeders_not_transformer` | Two feeders at 132 and 33 kV with unequal power | Line record |

Records for the Internal and External Fault Inspector (132/33 kV or 132/33/11 kV, 50 MVA, with relay signals). Side-1 is HV, Side-2 LV, Side-3 TV:

| Record | What was simulated | Expected Fault Place | Protection Operation |
| --- | --- | --- | --- |
| `place_external_3ph` | Dyn11, 3-phase fault on the 33 kV network | External, Side-2 | Stable |
| `place_external_2ph` | Clock 1, 2-phase fault on the 33 kV network, Side-2 CTs the other way round | External, Side-2 | Stable |
| `place_external_earth` | A-G on the 132 kV network, zero sequence from the transformer neutral | External, Side-1 | Stable |
| `place_external_impedance_12pc` | 3-phase fault on the 33 kV network, impedance 12 %, X/R 20 | External, Side-2; with 50 MVA entered the measured impedance is 12.0 % | Stable |
| `place_external_ct_saturation` | 3-phase fault with DC offset, the Side-2 CT of phase A saturates, 87T trips | External with a saturated CT | Unwanted trip |
| `place_external_no_load` | As the first one, no load before | External, CT direction assumed | Stable |
| `place_external_then_internal` | 80 ms outside, then inside | External, then internal | Correct |
| `place_internal_one_infeed` | 2-phase fault, fed from Side-1 only | Internal | Correct |
| `place_internal_two_infeeds` | Clock 5, 3-phase fault fed from both sides | Internal | Correct |
| `place_internal_no_trip` | Earth fault inside, no trip | Internal | No trip: Problem |
| `place_internal_turns` | A few turns: 180 A more in phase A of Side-1 | Internal | No trip: Problem |
| `place_three_sides_external` | Three sides, fault on the 11 kV network | External, Side-3 | Stable |
| `place_three_sides_internal` | Three sides, fault inside | Internal | Correct |

`expected-results.txt` has the verdict line the app gives for every record (version 1.69.0), with the highest 2nd and 5th harmonic of each phase.
`generate_records.py` makes the records again: `python3 generate_records.py records`.
