"""Local / remote record pairs with a known time offset, to test the L / R synchronisation.

    python generate_records.py [output folder]

A line with distributed parameters between two sources is solved exactly (positive, negative and zero sequence) for each
state of the network: load, fault, one breaker open, both open. The waveforms are the steady phasors of each state plus the
decaying DC part that keeps the current continuous. The change reaches each end after the travel time from the fault. Every
pair is written with the clock error, trigger times, sampling rates and time codes of its scenario, and expected-offsets.csv
gives the true offset: an instant t on the local record is t + offset on the remote record.
"""
import csv
import math
import os
import sys
import numpy as np

a = np.exp(2j * math.pi / 3)
A = np.array([[1, 1, 1], [1, a * a, a], [1, a, a * a]])
AI = np.linalg.inv(A)
SPEED = 290000.0                                    # km/s, travel of the first change
FAULTS = {'AG': 'A', 'BG': 'B', 'CG': 'C', 'AB': 'AB', 'BC': 'BC', 'CA': 'CA', 'ABG': 'AB', 'BCG': 'BC', 'CAG': 'CA', 'ABC': 'ABC'}


def fault_admittance(kind, rf):
    y = np.zeros((3, 3), complex)
    ph = ['ABC'.index(p) for p in FAULTS[kind]]
    g = 1 / max(rf, 1e-3)
    if kind.endswith('G') or kind == 'ABC':
        for p in ph:
            y[p, p] += g
    if len(ph) > 1 and not (kind.endswith('G')):
        for i in ph:
            for j in ph:
                if i < j:
                    y[i, i] += g; y[j, j] += g; y[i, j] -= g; y[j, i] -= g
    return AI @ y @ A                                # in sequence quantities


class Net:
    def __init__(self, c):
        self.w = 2 * math.pi * c['f']
        k = c['f'] / c['f0']
        self.z = [complex(c['R0'], c['X0'] * k), complex(c['R1'], c['X1'] * k), complex(c['R1'], c['X1'] * k)]
        self.y = [1j * c['B0'] * 1e-6 * k, 1j * c['B1'] * 1e-6 * k, 1j * c['B1'] * 1e-6 * k]
        e = c['kv'] * 1e3 / math.sqrt(3)
        self.e = {'L': [0, e, 0], 'R': [0, c.get('er', 1) * e * np.exp(1j * math.radians(c['angle'])), 0]}
        zs = c['zs']; zr = c['zr']
        self.zs = {'L': [3 * zs, zs, zs], 'R': [2 * zr, zr, zr]}
        self.len, self.d = c['len'], c['d']

    def abcd(self, s, d):
        g, zc = np.sqrt(self.z[s] * self.y[s]), np.sqrt(self.z[s] / self.y[s])
        return np.cosh(g * d), zc * np.sinh(g * d), np.sinh(g * d) / zc

    def state(self, closed, yf=None):
        """bus voltages and line currents of both ends (phases); closed: set of 'L', 'R'"""
        Y, J, sides = np.zeros((3, 3), complex) if yf is None else yf.astype(complex).copy(), np.zeros(3, complex), {}
        for side, d in (('L', self.d), ('R', self.len - self.d)):
            rows = []
            for s in range(3):
                ch, zsh, shz = self.abcd(s, d)
                if side in closed:                   # source behind zs, then the line: Thevenin equivalent at the fault
                    den = ch + shz * self.zs[side][s]
                    e, zt = self.e[side][s] / den, (zsh + ch * self.zs[side][s]) / den
                else:                                # open end: only the line capacitance
                    e, zt = 0, ch / shz
                Y[s, s] += 1 / zt; J[s] += e / zt; rows.append((e, zt, ch, zsh, shz))
            sides[side] = rows
        vf = np.linalg.solve(Y, J)
        out = {}
        for side in 'LR':
            v, i, line = np.zeros(3, complex), np.zeros(3, complex), np.zeros(3, complex)
            for s, (e, zt, ch, zsh, shz) in enumerate(sides[side]):
                j = (e - vf[s]) / zt
                line[s] = ch * vf[s] + zsh * j
                i[s] = shz * vf[s] + ch * j if side in closed else 0
                v[s] = line[s] if side in closed else self.e[side][s]
            out[side] = (A @ v, A @ i, A @ line)
        return out


BASE = dict(f0=50, f=50, kv=230, len=100, d=35, kind='AG', rf=5, R1=0.03, X1=0.3, R0=0.15, X0=1.0, B1=3.8, B0=2.4, zs=2 + 18j, zr=3 + 28j, angle=-12,
            pre=0.1, dur=0.08, post=0.06, fsL=4000, fsR=4000, lagR=0.0, clock=0.0, trigL=0.0, trigR=0.0, tau=0.03, codes=None, noise=0.0, line_vt=False,
            before=(), gap=0.02, seed=1, digits=6, utc=0, harm=0.0, cutR=None, ct_angle=0.0, sat=0.0, slow=None, blank=False, reverse=False, dead=False)
#   lagR   the remote record starts this much later (s)          clock  error of the remote clock (s)
#   trigL, trigR   trigger after the fault inception (s)         codes  time quality codes of a 2013 record


def waves(c, side, t):
    net, w = Net(c), 2 * math.pi * c['f']
    yf, T = fault_admittance(c['kind'], c['rf']), 0.0
    states = [(-9, net.state('LR'))] if not c['dead'] else [(-9, net.state('L' if c['dead'] == 'R' else 'R'))]
    if c['dead']:                                    # the dead end closes onto a line that is already faulted
        states = [(-9, net.state('')), (T, net.state('LR', yf))]
    else:
        states.append((T, net.state('LR', yf)))
    states += [(T + c['dur'], net.state('R', yf)), (T + c['dur'] + c['gap'], net.state(''))]
    delay = (c['d'] if side == 'L' else c['len'] - c['d']) / SPEED
    v, i = np.zeros((len(t), 3)), np.zeros((len(t), 3))
    ph = lambda p, tt: (p[None, :] * math.sqrt(2) * np.exp(1j * w * np.asarray(tt))[:, None]).real
    dc, at = np.zeros(3), 0.0
    for n, (t0, st) in enumerate(states):
        t0 += delay if n and not (c['dead'] and n == 1) else 0
        t1 = states[n + 1][0] + (delay if not (c['dead'] and n == 0) else 0) if n + 1 < len(states) else 9e9
        V, I, line = st[side]
        if c['line_vt']:
            V = line
        if n:
            old = ph(states[n - 1][1][side][1], [t0])[0] + dc * math.exp(-(t0 - at) / c['tau'])
            dc, at = (old - ph(I, [t0])[0]) * (np.abs(I).max() > 0), t0
        m = (t >= t0) & (t < t1)
        v[m] = ph(V, t[m]); i[m] = ph(I, t[m]) + (dc[None, :] * np.exp(-(t[m] - at) / c['tau'])[:, None] if n else 0)
    if c['harm']:
        v += c['harm'] * np.stack([c['kv'] * 816 * np.cos(5 * w * t + p * 2 * math.pi / 3) for p in range(3)], 1)
    if c['ct_angle'] and side == 'R':                # a phase error of the remote current transformers
        s = c['ct_angle'] / 360 / c['f']; i = np.stack([np.interp(t + s, t, i[:, p]) for p in range(3)], 1)
    if c['sat'] and side == 'R':                     # a simple saturated CT: the flux is limited
        for p in range(3):
            lim, flux, dt = c['sat'] * np.abs(i[:, p]).max() / w, 0.0, t[1] - t[0]
            for k in range(len(t)):
                x = i[k, p]; flux += x * dt
                if abs(flux) > lim and flux * x > 0:
                    flux = math.copysign(lim, flux); i[k, p] = 0.15 * x
    if c['reverse'] and side == 'R':
        i = -i
    rng = np.random.default_rng(c['seed'] + (side == 'R'))
    return v + rng.normal(0, 1, v.shape) * c['noise'] * c['kv'] * 816, i + rng.normal(0, 1, i.shape) * c['noise'] * 1000


def stamp(sec, digits):
    """seconds after 10:00:00 on 1 December 2026 as a CFG time"""
    u = round(sec * 10 ** digits); q, r = divmod(u, 10 ** digits)
    h, m = divmod(36000 + q, 3600); d, h = divmod(h, 24)
    return f'{1 + d:02d}/12/2026,{h:02d}:{m // 60:02d}:{m % 60:02d}' + (f'.{r:0{digits}d}' if digits else '')


def write(folder, name, side, c):
    fs = c['fs' + side]
    start = -c['pre'] + (c['lagR'] if side == 'R' else 0)
    n = int(round((c['pre'] + c['dur'] + c['gap'] + c['post'] - (c['lagR'] if side == 'R' else 0)) * fs))
    t = start + np.arange(n) / fs
    rates, order = [(fs, n)], None
    if c['slow'] and side == 'R':                    # two sampling rates: slow, then fast from 20 ms before the fault
        n1 = int(round((-0.02 - start) * c['slow']))
        t = np.concatenate([start + np.arange(n1) / c['slow'], start + n1 / c['slow'] + np.arange(int((n / fs - n1 / c['slow']) * fs)) / fs])
        n = len(t); rates = [(c['slow'], n1), (fs, n)]
    v, i = waves(c, side, t)
    kv, ki = max(np.abs(v).max() / 1e3 / 30000, 1e-6), max(np.abs(i).max() / 30000, 1e-4)
    data = np.round(np.column_stack([v / 1e3 / kv, i / ki])).astype(int)
    station = 'LOCAL SUB' if side == 'L' else 'REMOTE SUB'
    year = 2013 if c['codes'] else 1999
    ct = (1200, 1) if side == 'L' else (2000, 1)
    cfg = [f'{station},{name}_{side},{year}', '6,6A,0D']
    cfg += [f'{k + 1},V{p},{p},,kV,{kv:.6e},0,0,-32767,32767,{c["kv"] * 1000},110,P' for k, p in enumerate('ABC')]
    cfg += [f'{k + 4},I{p},{p},,A,{ki:.6e},0,0,-32767,32767,{ct[0]},{ct[1]},P' for k, p in enumerate('ABC')]
    cfg += [str(c['f0']), str(len(rates))] + [f'{r},{e}' for r, e in rates]
    trig = c['trig' + side]; err = c['clock'] + c['utc'] * 3600 if side == 'R' else 0
    base = 60.0                                      # the fault is at 10:01:00 true time
    cfg += ['', ''] if c['blank'] and side == 'R' else [stamp(base + start + err, c['digits']), stamp(base + trig + err, c['digits'])]
    cfg += ['BINARY', '1']
    if c['codes']:
        cfg += [f'{0 if side == "L" else c["utc"]},0', f'{c["codes"][side == "R"]},0']
    with open(os.path.join(folder, f'{name}_{side}.cfg'), 'w', newline='') as f:
        f.write('\r\n'.join(cfg) + '\r\n')
    rec = np.zeros(n, dtype=[('n', '<u4'), ('t', '<u4'), ('x', '<i2', 6)])
    rec['n'] = np.arange(1, n + 1); rec['t'] = np.round((t - t[0]) * 1e6); rec['x'] = data
    rec.tofile(os.path.join(folder, f'{name}_{side}.dat'))
    # time 0 of the app: the trigger, or the first sample without usable times (then the start is time 0)
    if c['blank'] and side == 'R':
        return start
    q = 10 ** c['digits']; return start + (round((base + trig + err) * q) - round((base + start + err) * q)) / q


def scenarios():
    S = []
    add = lambda group, name, note, **k: S.append((group, name, note, dict(BASE, **k)))
    # 1 both clocks on GPS
    gps = dict(codes=('0', '0'))
    add('gps', 'gps_same_trigger', 'Both on GPS, same trigger', **gps)
    add('gps', 'gps_trigger_12ms', 'Both on GPS, remote triggers 12 ms later', trigR=0.012, **gps)
    add('gps', 'gps_trigger_-35ms', 'Both on GPS, local triggers 35 ms later', trigL=0.035, **gps)
    add('gps', 'gps_rates_4k_1200', 'Both on GPS, 4000 and 1200 samples per second', fsR=1200, trigR=0.007, **gps)
    add('gps', 'gps_utc_plus6', 'Both on GPS, remote in local time (UTC +6)', utc=6, trigR=0.004, **gps)
    add('gps', 'gps_no_code', 'GPS, but the CFG has no quality code', trigR=0.0083)
    add('gps', 'gps_no_code_late_start', 'As before, the remote record starts 30 ms later', trigR=0.0061, lagR=0.03)
    # 2 the remote clock is not on GPS
    for ms in (0.4, -1.7, 3.2, 7.5, -10, 13, 47, -380):
        add('clock', f'clock_{ms:+g}ms'.replace('.', 'p'), f'Remote clock {ms:+g} ms wrong, no quality code', clock=ms / 1000, trigR=0.005)
    add('clock', 'clock_code_F', 'Remote clock 2.6 ms wrong, quality code F', clock=0.0026, codes=('0', 'F'))
    add('clock', 'clock_102s', 'Remote clock 102 s wrong, times with 2 decimals', clock=102.25, digits=2)
    add('clock', 'clock_blank', 'The remote record has no times', blank=True)
    add('clock', 'clock_1day', 'Remote clock 1 day and 5 h wrong', clock=104400)
    # 3 every fault type, other places, resistance and load (remote clock 4.4 ms wrong)
    for k, kind in enumerate(FAULTS):
        add('type', f'type_{kind}', f'{kind} fault at {10 + 9 * k} km', kind=kind, d=10 + 9 * k, rf=(0.1, 5, 20)[k % 3], clock=0.0044, trigR=0.003, angle=(-20, 15)[k % 2], seed=k + 5)
    for d in (1, 50, 99):
        add('place', f'place_{d}km', f'AG fault at {d} km of 100 km', d=d, clock=-0.0031)
    add('place', 'rf_100ohm', 'AG fault with 100 ohm', rf=100, clock=0.0052)
    add('place', 'rf_250ohm', 'AG fault with 250 ohm', rf=250, clock=0.0052)
    add('load', 'load_none', 'No load before the fault', angle=0, clock=0.0029)
    add('load', 'load_heavy', 'Heavy load (35 degrees)', angle=-35, clock=0.0029)
    add('load', 'load_import', 'Heavy import (30 degrees)', angle=30, clock=0.0029)
    # 4 weak and open ends
    add('weak', 'weak_remote', 'Weak remote end', zr=20 + 400j, clock=0.0063)
    add('weak', 'weak_remote_ABC', 'Weak remote end, three-phase fault', zr=20 + 400j, kind='ABC', clock=0.0063)
    add('weak', 'dead_line_BG', 'The line was dead: closed onto a B-G fault', dead='LR', kind='BG', line_vt=True, clock=0.0021)
    add('weak', 'dead_line_CA', 'The line was dead: closed onto a C-A fault', dead='LR', kind='CA', line_vt=True, clock=-0.0036)
    # 5 frequency
    for f in (49, 49.7, 50.4, 51):
        add('freq', f'freq_{f:g}Hz'.replace('.', 'p'), f'System at {f:g} Hz', f=f, clock=0.0041)
    add('freq', 'freq_60Hz', '60 Hz system, 1000 and 1920 samples per second', f=60, f0=60, fsL=1000, fsR=1920, clock=0.0041)
    add('freq', 'freq_60Hz_59p8', '60 Hz system at 59.8 Hz', f=59.8, f0=60, fsL=960, fsR=3840, clock=-0.0024)
    # 6 sampling and length of the record
    for x, y in ((600, 1000), (1000, 5000), (2000, 20000), (1920, 800)):
        add('rate', f'rate_{x}_{y}', f'{x} and {y} samples per second', fsL=x, fsR=y, clock=0.0037)
    add('rate', 'rate_two_in_one', 'Remote record with two rates, 1000 then 4000', slow=1000, clock=0.0037)
    add('rate', 'short_pre_50ms', '50 ms before the fault at both ends', pre=0.05, clock=-0.0028)
    add('rate', 'short_pre_remote_45ms', '45 ms before the fault at the remote end', lagR=0.055, clock=-0.0028)
    add('rate', 'long_pre_300ms', '300 ms before the fault', pre=0.3, clock=0.0066)
    # 7 longer and shorter lines
    add('line', 'line_10km', '10 km line', len=10, d=4, clock=0.0034, angle=-3)
    add('line', 'line_300km', '300 km line', len=300, d=210, kv=400, clock=0.0034, angle=-25)
    # 8 measuring errors
    add('error', 'noise_1pc', '1 % noise', noise=0.01, clock=0.0034)
    add('error', 'harmonics_4pc', '4 % 5th harmonic in the voltages', harm=0.04, clock=0.0034)
    add('error', 'ct_angle_1deg', 'Remote CTs 1 degree off', ct_angle=1, clock=0.0034)
    add('error', 'ct_saturated', 'Remote CTs saturate', sat=0.5, clock=0.0034, zr=1 + 8j, tau=0.06, d=80)
    add('error', 'ct_reversed', 'Remote CTs connected the other way round', reverse=True, clock=0.0034)
    return S


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'records')
    os.makedirs(out, exist_ok=True)
    rows = []
    for group, name, note, c in scenarios():
        z = {side: write(out, name, side, c) for side in 'LR'}       # true time of each record's time 0 (0 = fault inception)
        rows.append([name, group, note, f'{(z["L"] - z["R"]) * 1000:.4f}', c['kind'], c['len'], c['d'], c['R1'], c['X1'], c['B1'], c['R0'], c['X0'], c['B0']])
    with open(os.path.join(out, '..', 'expected-offsets.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow('name,group,scenario,offset_ms,fault,length_km,distance_km,R1,X1,B1,R0,X0,B0'.split(',')); w.writerows(rows)
    print(len(rows), 'pairs')
