# Synchronisation test records

62 pairs of local (`_L`) and remote (`_R`) records with a known time offset, to test the L / R synchronisation (⇄). They are calculated, not from a real station.

| File | What it is |
| --- | --- |
| `records/` | The record pairs (COMTRADE, binary) |
| `expected-offsets.csv` | True offset, fault and line data (Ω/km and µS/km, primary) of each pair |
| `results.csv` | Error of the automatic synchronisation for each pair, in 1.66.0 and 1.68.0 |
| `generate_records.py` | The generator (Python with numpy): `python generate_records.py` writes the records again |

An instant *t* on the local record is *t* + offset on the remote record.

## Results

Largest error of the automatic synchronisation, in ms:

| Scenarios | Pairs | 1.66.0 | 1.68.0 | 1.68.0, no line data | 1.68.0, X1 20 % too high |
| --- | --- | --- | --- | --- | --- |
| Both clocks on GPS: different trigger times, rates, UTC offsets | 7 | 0.58 | 0.00 | 0.00 | 0.00 |
| Remote clock wrong by 0.4 ms to 1 day, or no times at all | 12 | 0.25 | 0.00 | 0.40 | 0.05 |
| All ten fault types | 10 | 0.25 | 0.00 | 0.25 | 0.09 |
| Fault place 1 to 99 km, resistance 100 and 250 Ω | 5 | 0.50 | 0.00 | 0.25 | 0.05 |
| No load, heavy load, import | 3 | 0.25 | 0.00 | 0.00 | 0.15 |
| Weak remote end, line switched onto a fault | 4 | 2.00 | 0.00 | 0.00 | 0.06 |
| 49 to 51 Hz, 60 Hz | 6 | 0.52 | 0.01 | 0.39 | 0.06 |
| Sampling rates 600 to 20000 Hz, two rates, 45 ms to 300 ms before the fault | 8 | 0.73 | 0.00 | 0.36 | 0.05 |
| 10 km and 300 km lines | 2 | 0.50 | 0.00 | 0.25 | 0.17 |
| Noise, harmonics, CT angle error, saturated or reversed CTs | 5 | 0.25 | 0.05 | 0.25 | 0.05 |

1 ms is 18° at 50 Hz. In 1.66.0 the automatic synchronisation used only the fault inception.

## Limits

- The records come from a model with the same line equations as the app, exact line data and steady phasors before the fault, so the errors here are the smallest that can be expected. Real records have measuring errors that add to these numbers: 1° between the voltage transformers of the two ends is 0.056 ms at 50 Hz.
- Without line data and GPS, the result is good to about one sample of the slower record.
- A clock error of less than about 1 ms cannot be seen without line data (pair `clock_+0p4ms`).
- A line that was dead before a three-phase fault gives no phasor result; the fault inception is used.
