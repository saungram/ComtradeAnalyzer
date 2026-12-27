# Transformer test records

Simulated records for the Transformer Analysis, the inrush headsup and the CT saturation check. Each record has a known answer.
Open one with **File → Open** (the `.cfg` and `.dat` together). The record type is guessed as Transformer from the channel names.

| Record | What was simulated | Expected verdict |
| --- | --- | --- |
| `inrush` | Energisation at 0 ms, decay time constant 0.35 s | Inrush (energisation) |
| `inrush_slow` | Energisation, decay time constant 1.0 s, one phase without inrush | Inrush (energisation), slower decay |
| `inrush_hv_lv` | Energisation from the HV side, LV breaker open (two current groups) | Inrush on HV, nothing on LV |
| `sympathetic` | Load before, then inrush added while the voltage stays | Inrush (not called a fault) |
| `overexcitation` | 1.25 pu voltage, 45 % 5th harmonic | Over-Excitation |
| `fault` | A-B fault for 100 ms, no DC offset | Fault current, 2nd harmonic below 15 % |
| `fault_dc` | The same fault with full DC offset | Fault current, not inrush and not saturation |
| `fault_ct_saturation` | A-B fault for 200 ms, the phase A CT saturates | Fault current and possible CT saturation of phase A (not inrush) |
| `load` | Load only | No inrush, over-excitation or fault found |

`expected-results.txt` has the verdict line the app gives for every record (version 1.67.0), with the highest 2nd and 5th harmonic of each phase.
`generate_records.py` makes the records again: `python3 generate_records.py records`.
