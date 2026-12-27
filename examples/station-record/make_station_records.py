"""Makes the two practice records of a whole station (a DFDR record with several bays): a fast one with waveforms and a slow
one with RMS values of the same event. Station, bays and values are made up. Run: python3 make_station_records.py

The event: a phase A to earth fault on RIVERTON-2 at 0 ms, tripped after 60 ms, breaker open at 100 ms.
  MILLBROOK-1   healthy line with its own PT
  MILLBROOK-2   healthy line without a PT (the app takes the bus voltage)
  RIVERTON-2    the faulted line
  LAKESIDE-1    line between two breakers: one CT set for each, facing opposite ways (line current = BUS CT - TIE CT)
  TR-1          transformer
  HILLTOP-1     line out of service
  BC-1          bus coupler with the PT of both buses

demo_station_fast_2 is a second recorder of the same station: another sampling rate, a trigger 4 ms later, and a clock that
is 1.8 ms ahead. Opened together with demo_station_fast, the app finds a correction of -1.8 ms from the bus voltages.
  OAKDALE-1     healthy line
  TR-2          transformer
  BS-1          bus section with the PT of its bus
"""
import math, os, struct

HERE = os.path.dirname(os.path.abspath(__file__))
F, FS, PRE, POST = 50.0, 2400, 0.2, 0.6
KV = 230e3 / math.sqrt(3)
T_CLR = 0.1

def ph(m, deg):
    return m * complex(math.cos(math.radians(deg)), math.sin(math.radians(deg)))

def three(m, deg):
    return [ph(m, deg), ph(m, deg - 120), ph(m, deg + 120)]

V0 = three(KV, 0)
VF = [ph(0.45 * KV, -3), ph(0.97 * KV, -122), ph(0.98 * KV, 121)]
def add(a, b): return [x + y for x, y in zip(a, b)]
def neg(a): return [-x for x in a]

DEAD = [0j] * 3
# bay, sets: name of the set, unit, primary, secondary, before / during / after the fault
flt = lambda load, a: add(load, [a, 0j, 0j])
L1, L2, R2, K1, T1 = three(420, -12), three(380, -14), three(350, -10), three(500, -15), three(610, -20)
TIE = three(140, 30)
BAYS = [
    ('MILLBROOK-1', [('CT', 'A', 1200, 1, L1, flt(L1, ph(620, 105)), L1), ('PT', 'V', 230000, 110, V0, VF, V0)], ['M1 TRIP', 'M2 TRIP', 'CB OPEN']),
    ('MILLBROOK-2', [('CT', 'A', 1200, 1, L2, flt(L2, ph(560, 105)), L2)], ['M1 TRIP', 'M2 TRIP', 'CB OPEN']),
    ('RIVERTON-2', [('CT', 'A', 1200, 1, R2, flt(R2, ph(6400, -78)), DEAD), ('PT', 'V', 230000, 110, V0, VF, V0)], ['M1 TRIP', 'M2 TRIP', 'M1 Z1 TRIP', 'CB OPEN']),
    ('LAKESIDE-1', [('BUS CT', 'A', 2000, 1, add(K1, TIE), flt(add(K1, TIE), ph(500, 100)), add(K1, TIE)), ('TIE CT', 'A', 2000, 1, TIE, flt(TIE, ph(180, 100)), TIE), ('PT', 'V', 230000, 110, V0, VF, V0)], ['M1 TRIP', 'BUS CB OPEN', 'TIE CB OPEN']),
    ('TR-1', [('HV CT', 'A', 1000, 1, T1, flt(T1, ph(900, 102)), T1)], ['87T TRIP', '51 TRIP', 'CB OPEN']),
    ('HILLTOP-1', [('CT', 'A', 1200, 1, DEAD, DEAD, DEAD), ('PT', 'V', 230000, 110, DEAD, DEAD, DEAD)], ['M1 TRIP', 'CB OPEN']),
    ('BC-1', [('CT', 'A', 2000, 1, three(210, -8), flt(three(210, -8), ph(300, 100)), three(210, -8)), ('BB1 PT', 'V', 230000, 110, V0, VF, V0), ('BB2 PT', 'V', 230000, 110, V0, VF, V0)], ['CB OPEN']),
]
EVENTS = {'RIVERTON-2:M1 TRIP': 0.030, 'RIVERTON-2:M1 Z1 TRIP': 0.028, 'RIVERTON-2:M2 TRIP': 0.034, 'RIVERTON-2:CB OPEN': 0.085}

O1, T2 = three(290, -11), three(480, -19)
BAYS_2 = [
    ('OAKDALE-1', [('CT', 'A', 1200, 1, O1, flt(O1, ph(540, 104)), O1)], ['M1 TRIP', 'M2 TRIP', 'CB OPEN']),
    ('TR-2', [('HV CT', 'A', 1000, 1, T2, flt(T2, ph(850, 101)), T2)], ['87T TRIP', '51 TRIP', 'CB OPEN']),
    ('BS-1', [('CT', 'A', 2000, 1, three(160, -6), flt(three(160, -6), ph(240, 100)), three(160, -6)), ('BB1 PT', 'V', 230000, 110, V0, VF, V0)], ['CB OPEN', 'BUSBAR PROT TRIP']),
]

def digitals(bays):
    return [(f'{b}:{d}', EVENTS.get(f'{b}:{d}'), b == 'HILLTOP-1' and 'OPEN' in d) for b, _, ds in bays for d in ds]

def write(name, analog, digital, rate, pre, rows, kind, trig=30.0):
    n = len(rows)
    lines = [f'DEMO STATION,{kind},1999', f'{len(analog) + len(digital)},{len(analog)}A,{len(digital)}D']
    scale = [max(max(abs(r[i]) for r in rows), 1e-3) / 32000 for i in range(len(analog))]
    for i, (nm, p, u, pri, sec) in enumerate(analog):
        lines.append(f'{i + 1},{nm},{p},,{u},{scale[i]:.9g},0,0,-32767,32767,{pri},{sec},P')
    for i, (nm, _, on) in enumerate(digital):
        lines.append(f'{i + 1},{nm},,,{1 if on else 0}')
    t = lambda s: '01/03/2025,10:15:%09.6f' % s
    lines += ['50', '1', f'{rate},{n}', t(trig - pre), t(trig), 'BINARY', '1']
    with open(os.path.join(HERE, name + '.cfg'), 'w', newline='') as f:
        f.write('\r\n'.join(lines) + '\r\n')
    with open(os.path.join(HERE, name + '.dat'), 'wb') as f:
        for k, r in enumerate(rows):
            s = k / rate - pre
            f.write(struct.pack('<II', k + 1, round(k / rate * 1e6)))
            f.write(struct.pack(f'<{len(r)}h', *[round(v / scale[i]) for i, v in enumerate(r)]))
            words = [0] * math.ceil(len(digital) / 16)
            for i, (_, at, on) in enumerate(digital):
                if on or (at is not None and s >= at):
                    words[i // 16] |= 1 << (i % 16)
            f.write(struct.pack(f'<{len(words)}H', *words))

def fast(name, bays, fs, kind, late=0.0, ahead=0.0):   # late: trigger after the fault, ahead: error of the clock (s)
    an, sig = [], []
    for b, sets, _ in bays:
        for nm, u, pri, sec, a, f, c in sets:
            for i, p in enumerate('ABC'):
                an.append((f'{b} {nm}:{"I" if u == "A" else "V"} {p}', p, u, pri, sec)); sig.append((a[i], f[i], c[i], u))
            if u == 'A':
                an.append((f'{b} {nm}:I N', 'N', u, pri, sec)); sig.append((sum(a), sum(f), sum(c), u))
    rows, w = [], 2 * math.pi * F
    for k in range(int((PRE + POST) * fs)):
        t = k / fs - PRE + late; r = []
        for a, f, c, u in sig:
            x = a if t < 0 else f if t < T_CLR else c
            v = (x * complex(math.cos(w * t), math.sin(w * t))).real
            if u == 'A' and 0 <= t < T_CLR:   # the decaying offset: the current does not jump
                v += (a - f).real * math.exp(-t / 0.03)
            r.append(v * math.sqrt(2))
        rows.append(r)
    write(name, an, digitals(bays), fs, PRE, rows, kind, 30 + late + ahead)

def slow():
    rate, pre, n = 50, 2.0, 1000
    an, sig = [], []
    for b, sets, _ in BAYS:
        for nm, u, pri, sec, a, f, c in sets:
            for i, p in enumerate('ABC'):
                an.append((f'{b} {nm}:{"I" if u == "A" else "V"} RMS PH {p}', p, u, pri, sec)); sig.append((abs(a[i]), abs(f[i]), abs(c[i])))
    an.append(('BC-1 BB1:FREQUENCY', '', 'Hz', 1, 1))
    rows = []
    for k in range(n):
        t = k / rate - pre
        swing = 1 + (0.04 * math.exp(-t / 4) * math.sin(2 * math.pi * 0.8 * t) if t > T_CLR else 0)
        r = [(a if t < 0 else f if t < T_CLR else c * swing) for a, f, c in sig]
        r.append(50 - (0.18 * math.exp(-t / 6) * math.sin(2 * math.pi * 0.25 * t) if t > 0 else 0))
        rows.append(r)
    write('demo_station_slow', an, [], rate, pre, rows, 'DFDR-1 SLOW')

fast('demo_station_fast', BAYS, FS, 'DFDR-1 FAST'); fast('demo_station_fast_2', BAYS_2, 4800, 'DFDR-2 FAST', 0.004, 0.0018); slow()
