# Practice records of a whole station

Two made-up records of one event, as a station fault recorder (DFDR) writes them. Station, bays and values are not from a real station.

| File | What it is |
| --- | --- |
| `demo_station_fast.cfg`, `.dat` | Waveforms, 2400 samples per second, seven bays |
| `demo_station_slow.cfg`, `.dat` | RMS values and frequency of the same event, 50 per second for 20 s |
| `make_station_records.py` | The generator (Python, no packages needed) |

**The case:** an A-G fault on RIVERTON-2, tripped after 28 ms, breaker open and fault cleared at 85 to 100 ms.

**What the app shows**

- The Station Overview opens first: fault on RIVERTON-2, trip after 28.3 ms, breaker after 85.4 ms; MILLBROOK-1, MILLBROOK-2 and TR-1 fed the fault. RIVERTON-2 shows the fault summary (AG); the other bays show "Disturbance Seen at This Bay".
- MILLBROOK-2 and TR-1 have no PT: they use the voltage of BC-1 BB1.
- LAKESIDE-1 has two CT sets that face opposite ways: Merge Two CTs, Subtract, gives a load of 500 A (Add would give 726 A).
- HILLTOP-1 is out of service.
