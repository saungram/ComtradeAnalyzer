# Fault Checks test records

Simulated records with known answers for the **Fault Checks** section (View → Fault Checks). They are test material only: the app does not load them, so they do not change its speed or size in the browser.

| File | What it is |
| --- | --- |
| `records/*.cfg`, `*.dat` | 69 COMTRADE records: a 132 kV, 100 km line between two sources, solved in phase quantities |
| `generate_records.py` | The generator (Python with numpy): `python generate_records.py records` writes them again |
| `expected-results.txt` | The line every check gives for every record (version 1.65.0) |

## Line parameters for the expected results

Enter these in Fault Analysis (primary ohms) before comparing: length 100 km, R1 0.03, X1 0.3, R0 0.1, X0 1.0 Ω/km. Zones are the default ones of the zone builder (Z1 80 %, Z2 120 %, Z3 200 %, Z4 reverse 20 %; delays 0, 400, 800, 1200 ms).

## The records

| Name | Case |
| --- | --- |
| `f_*` | Forward fault of each of the ten types at 40 % of the line |
| `v_*` | The same types behind the relay (reverse) |
| `r_*` | The same types at 60 % with 10 Ω fault resistance |
| `ev1`, `ev2`, `ev3` | Evolving faults (AG then ABG; BC, BCG, ABC; CG then CAG) |
| `z2ok`, `late`, `nofail`, `unw`, `fast2` | Distance relay operation: correct zone 2 trip, late trip, failure to trip, unwanted trip, trip sooner than the zone time |
| `load`, `loadab`, `loadin` | Faults with load flowing out and in (fault location with fault resistance) |
| `sir`, `bus`, `bus2`, `weakearth` | Weak source (high SIR), faults at the bus, weakly earthed source |
| `q_*` | Record quality: clipped current, dead voltage phase, offset, reversed CT polarity, swapped phases, reversed VT polarity, reversed neutral |
| `acb`, `acbv` | Phase order ACB |
| `sw_*` | Power swings: stable, pole slip, small oscillation, a fault during a swing, a swing still going at the end |
| `ct0` to `ct8`, `long_tau` | CT saturation of different depth (`ct0` and `long_tau` do not saturate) |

The fault starts at 0.1 s in every fault record.
