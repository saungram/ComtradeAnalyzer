"""Practice records of the user manual: one A-G fault on a 100 km, 132 kV line, seen by the relays at both ends.

    python generate_records.py [output folder]

Two sources and a line are solved in phase quantities before, during and after the fault. The fault is at 40 km from
the local end (10 ohm). Both ends trip three-pole and reclose successfully. Voltages are from bus VTs.
"""
import math
import sys
import numpy as np

FS, F, END = 4000, 50, 0.9                      # samples per second, Hz, seconds
W = 2 * math.pi * F
T_TRIGGER, T_FAULT = 0.1, 0.1
a = np.exp(2j * math.pi / 3)
A = np.array([[1, 1, 1], [1, a * a, a], [1, a, a * a]])
inv = np.linalg.inv


def phase(z1, z0):
    """3x3 phase impedance matrix from sequence values"""
    return A @ np.diag([z0, z1, z1]) @ inv(A)


KM, D, RF, TAU = 100, 40, 10, 0.03
ZL = phase(0.03 + 0.3j, 0.1 + 1.0j)             # ohm per km
ZS, ZR = phase(1 + 10j, 2 + 20j), phase(2 + 15j, 3 + 30j)
EMF = 132e3 / math.sqrt(3) * np.array([1, a * a, a])
ES, ER = EMF, EMF * np.exp(1j * math.radians(-12))


def load():
    i = inv(ZS + KM * ZL + ZR) @ (ES - ER)
    return (ES - ZS @ i, i), (ER + ZR @ i, -i)


def fault():
    yf = np.zeros((3, 3), complex)
    yf[0, 0] = 1 / RF
    za, zb = ZS + D * ZL, ZR + (KM - D) * ZL
    vf = np.linalg.solve(inv(za) + inv(zb) + yf, inv(za) @ ES + inv(zb) @ ER)
    il, ir = inv(za) @ (ES - vf), inv(zb) @ (ER - vf)
    return (ES - ZS @ il, il), (ER - ZR @ ir, ir)


def wave(phasor, t):
    return (phasor * math.sqrt(2) * np.exp(1j * W * t)).real


def write(name, station, end, t_open, t_close, digitals):
    pre, flt = load()[end], fault()[end]
    dead = ((ES, ER)[end], np.zeros(3))
    n = int(END * FS)
    v, i = np.zeros((n, 3)), np.zeros((n, 3))
    dc = wave(pre[1], T_FAULT) - wave(flt[1], T_FAULT)
    for k in range(n):
        t = k / FS
        if t < T_FAULT or t >= t_close:
            v[k], i[k] = wave(pre[0], t), wave(pre[1], t)
        elif t < t_open:
            v[k], i[k] = wave(flt[0], t), wave(flt[1], t) + dc * math.exp(-(t - T_FAULT) / TAU)
        else:
            v[k] = wave(dead[0], t)
    analog = [('VA', 'A', 'kV', 0.01, 132000, 110), ('VB', 'B', 'kV', 0.01, 132000, 110), ('VC', 'C', 'kV', 0.01, 132000, 110),
              ('IA', 'A', 'A', 0.5, 1200, 1), ('IB', 'B', 'A', 0.5, 1200, 1), ('IC', 'C', 'A', 0.5, 1200, 1)]
    data = np.round(np.column_stack([v / 1e3, i]) / np.array([c[3] for c in analog])).astype(int)
    cfg = [f'{station},DEMO RELAY 21,1999', f'{6 + len(digitals)},6A,{len(digitals)}D']
    cfg += [f'{k + 1},{c[0]},{c[1]},,{c[2]},{c[3]},0,0,-32767,32767,{c[4]},{c[5]},P' for k, c in enumerate(analog)]
    cfg += [f'{k + 1},{d},,,0' for k, d in enumerate(digitals)]
    cfg += [str(F), '1', f'{FS},{n}', '01/12/2026,10:00:00.000000', f'01/12/2026,10:00:00.{int(T_TRIGGER * 1e6):06d}', 'ASCII', '1']
    folder = sys.argv[1] if len(sys.argv) > 1 else '.'
    with open(f'{folder}/{name}.cfg', 'w', newline='') as f:
        f.write('\r\n'.join(cfg) + '\r\n')
    with open(f'{folder}/{name}.dat', 'w', newline='') as f:
        for k in range(n):
            t = k / FS
            on = [int(any(p <= t < q for p, q in spans)) for spans in digitals.values()]
            f.write(','.join(map(str, [k + 1, round(t * 1e6), *data[k], *on])) + '\r\n')


def signals(pick, trip, t_open, t_close):
    return {
        '21 START': [(pick, t_open + 0.01)], '21 START PH A': [(pick, t_open + 0.01)], '21 FORWARD': [(pick + 0.003, t_open + 0.01)],
        '21 Z1 PICKUP': [(trip - 0.004, t_open + 0.005)], '21 Z2 PICKUP': [(pick + 0.004, t_open + 0.005)], '21 TRIP Z1': [(trip, t_open + 0.02)],
        '67N PICKUP': [(pick + 0.006, t_open + 0.012)], 'CARRIER SEND': [(trip + 0.001, t_open + 0.1)], 'CB OPEN 52B': [(t_open, t_close)],
        '79 IN PROGRESS': [(trip + 0.002, t_close + 0.1)], '79 CLOSE CMD': [(t_close - 0.055, t_close + 0.02)], '79 SUCCESSFUL': [(t_close + 0.1, 9)],
        'VT FAIL': [], 'RELAY HEALTHY': [(0, 9)]}


if __name__ == '__main__':
    write('demo_local', 'NORTH SUB', 0, 0.165, 0.665, signals(0.112, 0.121, 0.165, 0.665))
    write('demo_remote', 'SOUTH SUB', 1, 0.170, 0.680, signals(0.113, 0.123, 0.170, 0.680))
