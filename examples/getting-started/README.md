# Practice records

Made-up records for the practice in the [user manual](../../README.md#1-quick-start) and for its pictures. They are not from a real station.

| File | What it is |
| --- | --- |
| `demo_local.cfg`, `.dat` | The relay at the local end (NORTH SUB) |
| `demo_remote.cfg`, `.dat` | The relay at the remote end (SOUTH SUB), for the R tab |
| `generate_records.py` | The generator (Python with numpy): `python generate_records.py` writes them again |

**The case:** an A-G fault at 40 km from the local end, 10 Ω, on a 100 km, 132 kV line. Zone 1 trips, the breakers open and the autoreclose is successful.

**Line parameters** (primary): length 100 km, R1 0.03, X1 0.3, R0 0.1, X0 1.0 Ω/km.

**What the app shows:** AG, 38.75 km from the local record alone (reactance method, the fault resistance adds the error) and 40.00 km with both records.
