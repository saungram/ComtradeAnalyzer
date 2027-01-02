"""Simulated transformer records for the Transformer Analysis of Comtrade Analyzer.

Every record has a known answer (see README.md). Run:  python3 generate_records.py records
The records are COMTRADE 1999 ASCII, 132 kV, 50 Hz, 4 kHz, HV CT 400/1.
"""
import math
import os
import sys

FS, F = 4000, 50
W, DT = 2 * math.pi * F, 1 / FS
VPK = 132e3 / math.sqrt(3) * math.sqrt(2)
VCH = [('VA', 'A', 'V', 132000, 110), ('VB', 'B', 'V', 132000, 110), ('VC', 'C', 'V', 132000, 110)]
HV = [('HV IA', 'A', 'A', 400, 1), ('HV IB', 'B', 'A', 400, 1), ('HV IC', 'C', 'A', 400, 1)]
LV = [('LV IA', 'A', 'A', 1600, 1), ('LV IB', 'B', 'A', 1600, 1), ('LV IC', 'C', 'A', 1600, 1)]


def write(out, name, chans, data, trig_ms=100, digs=()):
    """digs: relay and breaker signals as (name, time in s when it comes, or None), or (name, (it comes, it goes))."""
    digs = [(nm, t if isinstance(t, tuple) else (1e9 if t is None else t, 1e9)) for nm, t in digs]
    n = len(data[0])
    cfg = f"Sub T,{name},1999\r\n{len(chans) + len(digs)},{len(chans)}A,{len(digs)}D\r\n"
    for i, (nm, ph, unit, pri, sec) in enumerate(chans):
        cfg += f"{i + 1},{nm},{ph},,{unit},0.01,0,0,-999999,999999,{pri},{sec},P\r\n"
    for i, (nm, _) in enumerate(digs):
        cfg += f"{i + 1},{nm},,,0\r\n"
    cfg += (f"50\r\n1\r\n{FS},{n}\r\n01/12/2026,10:00:00.000000\r\n"
            f"01/12/2026,10:00:00.{trig_ms * 1000:06d}\r\nASCII\r\n1\r\n")
    with open(os.path.join(out, name + '.cfg'), 'w', newline='') as fo:
        fo.write(cfg)
    with open(os.path.join(out, name + '.dat'), 'w', newline='') as fo:
        for k in range(n):
            vals = ",".join([str(int(round(ch[k] / 0.01))) for ch in data] + ['1' if t[0] <= k * DT < t[1] else '0' for _, t in digs])
            fo.write(f"{k + 1},{int(k * 1e6 / FS)},{vals}\r\n")


def ang(t, p):
    return W * t - p * 2 * math.pi / 3


def volt(t, p, mag=1.0):
    return mag * VPK * math.sin(ang(t, p))


def load(t, p, amps=200.0, lag=0.4):
    return amps * math.sqrt(2) * math.sin(ang(t, p) - lag)


def inrush_current(t, t_on, p, residual, tau, gain=1500.0, knee=1.25):
    """Magnetising current of a saturating core: it flows only while the flux is above the knee."""
    if t < t_on:
        return 0.0
    te, ph0 = t - t_on, ang(t_on, p)
    flux = residual + (math.cos(ph0) - math.cos(W * te + ph0)) * math.exp(-te / tau)
    if flux > knee:
        return gain * (flux - knee)
    if flux < -knee:
        return gain * (flux + knee)
    return 0.0


def blank(n, chans):
    return [[0.0] * n for _ in range(chans)]


def rec_inrush(tau, residual=(0.8, -0.5, -0.2), seconds=1.2):
    n = int(seconds * FS)
    d = blank(n, 6)
    for k in range(n):
        t = k * DT
        for p in range(3):
            d[p][k] = volt(t, p)
            d[3 + p][k] = inrush_current(t, 0.1, p, residual[p], tau)
            if t >= 0.1:
                d[3 + p][k] += 3 * math.sin(ang(t, p) - 1.4)
    return d


def rec_inrush_short(tau):
    """An inrush that is over after 1 to 3 cycles: only the offset of the flux dies out."""
    n, res, t_on = int(0.5 * FS), (0.7, -0.4, -0.3), 0.1
    d = blank(n, 6)
    for k in range(n):
        t = k * DT
        for p in range(3):
            a, a0 = ang(t, p), ang(t_on, p)
            d[p][k] = volt(t, p)
            if t >= t_on:
                flux = (res[p] + math.cos(a0)) * math.exp(-(t - t_on) / tau) - math.cos(a)
                d[3 + p][k] += 3 * math.sin(a - 1.4) + (1500 * (abs(flux) - 1.15) * math.copysign(1, flux) if abs(flux) > 1.15 else 0)
    return d


def rec_inrush_low_h2():
    """Every core stays far in saturation: long pulses of one sign, short gaps, 2nd harmonic below 15 %. The record ends after 7 cycles."""
    n, t_on = int(0.24 * FS), 0.1
    d = blank(n, 6)
    for k in range(n):
        t = k * DT
        for p in range(3):
            d[p][k] = volt(t, p)
            if t >= t_on:
                sign = (1, -1, 1)[p]
                flux = (1.42 + 0.04 * p) * math.exp(-(t - t_on) / 3) - sign * math.cos(ang(t, p))
                d[3 + p][k] = sign * 600 * max(0.0, flux - 0.63)
    return d


def rec_sympathetic():
    """The transformer already carries load; a neighbour is energised and the inrush is added, the voltage stays."""
    n = int(1.2 * FS)
    d = blank(n, 6)
    for k in range(n):
        t = k * DT
        for p in range(3):
            d[p][k] = volt(t, p, 0.97 if t >= 0.1 else 1.0)
            d[3 + p][k] = load(t, p, 60) + 0.6 * inrush_current(t, 0.1, p, (0.7, -0.4, -0.3)[p], 0.6)
    return d


def rec_overexcitation():
    n = int(0.6 * FS)
    d = blank(n, 6)
    for k in range(n):
        t = k * DT
        for p in range(3):
            a = ang(t, p)
            d[p][k] = volt(t, p, 1.25)
            d[3 + p][k] = 40 * math.sin(a - 1.2) + 18 * math.sin(5 * a - 0.3) + 6 * math.sin(3 * a)
    return d


def rec_fault(dc=False, saturate=False, t0=0.1, t1=0.2, amps=5000.0, dip=0.7, opens=False):
    """A-B fault fed through the transformer. dc: full DC offset. saturate: the phase A CT saturates.
    dip: how far the voltage falls (pu). opens: the breaker opens at t1."""
    n = int(0.5 * FS)
    d = blank(n, 6)
    flux, limit = 0.0, 6.0
    for k in range(n):
        t = k * DT
        on = t0 <= t < t1
        for p in range(3):
            d[p][k] = volt(t, p, 1 - dip if (p < 2 and on) else 1.0)
            i = 0.0 if opens and t >= t1 else load(t, p)
            if p < 2 and on:
                te = t - t0
                wave = math.sin(W * t - 1.3)
                if dc:
                    wave -= math.sin(W * t0 - 1.3) * math.exp(-te / 0.06)
                i += (1 if p == 0 else -1) * amps * math.sqrt(2) * wave
            if saturate and p == 0:
                if abs(flux) >= limit and i * flux > 0:
                    i = 0.0
                else:
                    flux += i * DT
                if not on:
                    flux *= 0.999
            d[3 + p][k] = i
    return d


def rec_load():
    n = int(0.5 * FS)
    d = blank(n, 6)
    for k in range(n):
        t = k * DT
        for p in range(3):
            d[p][k] = volt(t, p)
            d[3 + p][k] = load(t, p)
    return d


def rec_two_windings():
    """Energised from the HV side with the LV breaker open: inrush on HV, nothing on LV."""
    d = rec_inrush(0.35)
    n = len(d[0])
    return d + blank(n, 3)


# ---- records with both sides: 132/33 kV, 50 MVA (rated 218.7 A and 874.8 A)
KV_H, KV_L = 132e3, 33e3


def names(prefix, unit, pri, sec, suffix=''):
    return [(f"{prefix}{unit_letter(unit)}{p}{suffix}", p, unit, pri, sec) for p in 'ABC']


def unit_letter(unit):
    return 'V' if unit == 'V' else 'I'


def rec_two_sides(clock=11, fault=None, facing=True, swap_lv=False, load_amps=150.0, angle=-0.3, lv_scale=1.0,
                  lv_shift=0.0, t0=0.1, t1=0.2):
    """HV and LV voltages and currents. clock: LV lags HV by 30 deg x clock (for a balanced system).
    fault: None, 'through' (3-phase fault on the 33 kV network) or 'internal' (3-phase fault fed from the HV side only).
    facing: both CTs point into the transformer. lv_scale and lv_shift break the relation between the sides on purpose."""
    n = int(0.4 * FS)
    d = blank(n, 12)
    ratio = KV_H / KV_L * lv_scale
    for k in range(n):
        t = k * DT
        on = fault is not None and t0 <= t < t1
        for p in range(3):
            q = {0: 0, 1: 2, 2: 1}[p] if swap_lv else p
            a, al = ang(t, p), ang(t, q) - math.radians(30 * clock)
            vh, vl = (1.0, 1.0) if not on else ((0.8, 0.1) if fault == 'through' else (0.3, 0.3))
            d[p][k] = vh * KV_H / math.sqrt(3) * math.sqrt(2) * math.sin(a)
            d[3 + p][k] = vl * KV_L / math.sqrt(3) * math.sqrt(2) * math.sin(al)
            ih = load_amps * math.sqrt(2) * math.sin(a + angle)
            il = ratio * load_amps * math.sqrt(2) * math.sin(al + angle + lv_shift)
            if on:
                amps = 1500.0 if fault == 'through' else 6000.0
                ih = amps * math.sqrt(2) * math.sin(a - 1.4)
                il = ratio * amps * math.sqrt(2) * math.sin(al - 1.4) if fault == 'through' else 0.0
            d[6 + p][k] = ih
            d[9 + p][k] = -il if facing else il
    return d


def two_side_records(out):
    vh, vl = names('BUS1 ', 'V', 132000, 110), names('BUS2 ', 'V', 33000, 110)
    ih, il = names('BAY1 ', 'A', 400, 1), names('BAY2 ', 'A', 1000, 1)
    named = names('HV ', 'V', 132000, 110) + names('LV ', 'V', 33000, 110) + names('HV ', 'A', 400, 1) + names('LV ', 'A', 1000, 1)

    def mix(d, order):
        return [d[i * 3 + p] for i in order for p in range(3)]
    write(out, 'two_sides_through_fault', named, rec_two_sides(11, 'through'), digs=[('87T TRIP', None), ('50/51 LV PICKUP', (0.112, 0.21)), ('50/51 LV TRIP', (0.16, 0.22)), ('LV CB OPEN', 0.198)])
    write(out, 'two_sides_internal_fault', named, rec_two_sides(1, 'internal'), digs=[('87T TRIP', (0.12, 0.23)), ('BUCHHOLZ TRIP', (0.17, 0.4)), ('86T LOCKOUT', 0.125), ('HV CB OPEN', 0.198), ('LV CB OPEN', 0.19)])
    # no hint in the names, and the LV groups come first
    write(out, 'two_sides_unnamed', vl + vh + il + ih, mix(rec_two_sides(11, 'through', facing=False), (1, 0, 3, 2)))
    # only the 33 kV voltage, no hint in the names
    write(out, 'two_sides_one_vt', vl + il + ih, mix(rec_two_sides(11, 'through'), (1, 3, 2)))
    write(out, 'two_sides_lv_phases_swapped', named, rec_two_sides(0, None, swap_lv=True))
    # two feeders at two voltage levels: not a transformer
    write(out, 'two_feeders_not_transformer', vh + vl + ih + il, rec_two_sides(0, 'internal', facing=False, lv_scale=0.5, lv_shift=0.5))


# ---- records for the Internal and External Fault Inspector: phasors, so that every kind of fault goes through the vector group.
# Side-1 132 kV, Side-2 33 kV, Side-3 11 kV, 50 MVA. Every CT points into the transformer unless away says otherwise.
A = complex(-0.5, math.sqrt(3) / 2)
KV = (132e3, 33e3, 11e3)


def through(i1, i2, i0=0.0):
    """Phase currents (A at 132 kV) from positive, negative and zero sequence."""
    return [i1 + i2 + i0, A * A * i1 + A * i2 + i0, A * i1 + A * A * i2 + i0]


def pol(m, deg):
    return m * complex(math.cos(math.radians(deg)), math.sin(math.radians(deg)))


def rec_place(clocks, stages, load=(150.0, -20.0), split=(1.0, 0.0), away=(), sat=None, dc=False, seconds=0.4, dead=(), KV=KV):
    """clocks: clock number of every side, the first is 0. stages: [(from s, to s, {side: (i1, i2, i0)}, voltages)], the currents are
    those flowing into the transformer in A at 132 kV, before the vector group; voltages: pu of each side
    (complex for a shift).
    load: A and degrees, shared by the other sides with split. sat: (side, phase, volt-time limit)."""
    n, m = int(seconds * FS), len(clocks)
    d = blank(n, 6 * m)
    lo = pol(*load)
    base = {0: (lo, 0, 0)}
    for j in range(1, m):
        base[j] = (-lo * split[j - 1], 0, 0)
    flux = 0.0
    for k in range(n):
        t = k * DT
        cur, volts = base, [1.0] * m
        t0 = None
        for a, b, c, v in stages:
            if a <= t < b:
                cur, volts, t0 = c, v, a
        for j in range(m):
            th = math.radians(30 * clocks[j])
            i1, i2, i0 = cur.get(j, (0, 0, 0))
            r = KV[0] / KV[j]
            i1, i2 = i1 * complex(math.cos(th), -math.sin(th)), i2 * complex(math.cos(th), math.sin(th))
            ph = through(i1, i2, i0)
            for p in range(3):
                v = volts[j][p] if isinstance(volts[j], (list, tuple)) else volts[j]
                if j in dead and t0 is None:
                    v = 0.0
                a = W * t - p * 2 * math.pi / 3 - th
                d[3 * j + p][k] = KV[j] / math.sqrt(3) * math.sqrt(2) * (complex(v).real * math.cos(a) - complex(v).imag * math.sin(a))
                w = ph[p] * r * math.sqrt(2) * (-1 if j in away else 1)
                e = complex(math.cos(W * t), math.sin(W * t))
                i = (w * e).real
                if dc and t0 is not None:
                    e0 = complex(math.cos(W * t0), math.sin(W * t0))
                    i -= (w * e0).real * math.exp(-(t - t0) / 0.06)
                if sat and sat[0] == j and sat[1] == p:
                    if abs(flux) >= sat[2] and i * flux > 0:
                        i = 0.0
                    else:
                        flux = (flux + i * DT) * 0.9995
                d[3 * (m + j) + p][k] = i
    return d


def side_names(m, kv=(132000, 33000, 11000), ct=(400, 1600, 3000)):
    out = []
    for unit, sec, pri in (('V', 110, kv), ('A', 1, ct)):
        for j in range(m):
            out += [(f"{('HV', 'LV', 'TV')[j]} {'V' if unit == 'V' else 'I'}{p}", p, unit, pri[j], sec) for p in 'ABC']
    return out


def place_records(out):
    f3 = pol(1500, -80)                                                # 3-phase, 6.9 x rated
    ab = (pol(1200, -80), pol(1200, 100), 0)                            # two phases
    ag = (pol(1000, -80), pol(1000, -80), pol(1000, -80))               # one phase to earth
    neg = lambda c, i0=None: tuple([-c[0], -c[1], -c[2] if i0 is None else i0])
    trip = lambda t: [('87T TRIP', t), ('87T 2ND HARM BLOCK', None), ('BUCHHOLZ TRIP', None), ('50/51 HV TRIP', None)]
    two = side_names(2)
    a, b = 0.1, 0.2
    write(out, 'place_external_3ph', two, rec_place((0, 11), [(a, b, {0: (f3, 0, 0), 1: (-f3, 0, 0)}, (0.8, 0.1))]), digs=trip(None))
    write(out, 'place_external_2ph', two, rec_place((0, 1), [(a, b, {0: ab, 1: neg(ab)}, (0.85, (0.9, 0.5, 0.5)))], away=(1,)), digs=trip(None))
    # earth fault on the 132 kV network: the zero sequence comes from the transformer neutral, the delta side does not see it
    write(out, 'place_external_earth', two, rec_place((0, 11), [(a, b, {0: ag, 1: neg(ag, 0)}, ((0.3, 1.0, 1.0), (0.8, 0.8, 0.95)))]), digs=trip(None))
    write(out, 'place_external_ct_saturation', two, rec_place((0, 11), [(a, 0.3, {0: (f3 * 2, 0, 0), 1: (-f3 * 2, 0, 0)}, (0.7, 0.05))], sat=(1, 0, 8.0), dc=True), digs=trip(0.13))
    write(out, 'place_internal_one_infeed', two, rec_place((0, 11), [(a, b, {0: ab}, ((0.6, 0.5, 0.9), (0.6, 0.5, 0.9)))]), digs=trip(0.12))
    write(out, 'place_internal_two_infeeds', two, rec_place((0, 5), [(a, b, {0: (pol(2000, -80), 0, 0), 1: (pol(900, -75), 0, 0)}, (0.3, 0.2))]), digs=trip(0.12))
    write(out, 'place_internal_no_trip', two, rec_place((0, 11), [(a, b, {0: ag, 1: (pol(200, -70), pol(200, -70), 0)}, ((0.5, 1.0, 1.0), (0.7, 0.8, 1.0)))]), digs=trip(None))
    # a few turns: 180 A more on Side-1 only, on top of the load
    lo = pol(150, -20)
    write(out, 'place_internal_turns', two, rec_place((0, 11), [(a, 0.3, {0: (lo + pol(90, -85), pol(90, -85), 0), 1: (-lo, 0, 0)}, (0.99, 0.98))]), digs=trip(None))
    write(out, 'place_external_then_internal', two, rec_place((0, 11), [(a, 0.18, {0: (f3, 0, 0), 1: (-f3, 0, 0)}, (0.8, 0.1)), (0.18, 0.28, {0: (pol(5000, -82), 0, 0), 1: (-f3 * 0.2, 0, 0)}, (0.4, 0.05))]), digs=trip(0.2))
    # voltages and currents that fit an impedance of 12 % at 50 MVA, X/R 20
    ib = 50e6 / math.sqrt(3) / 132e3
    zt = pol(0.12, math.degrees(math.atan(20)))
    il, iff = pol(0.6, -20), pol(5.5, -84)
    d = rec_place((0, 11), [(0.0, a, {0: (il * ib, 0, 0), 1: (-il * ib, 0, 0)}, (1.0, 1 - zt * il)), (a, b, {0: (iff * ib, 0, 0), 1: (-iff * ib, 0, 0)}, (0.75, 0.75 - zt * iff)),
                            (b, 1, {0: (il * ib, 0, 0), 1: (-il * ib, 0, 0)}, (1.0, 1 - zt * il))])
    write(out, 'place_external_impedance_12pc', two, d, digs=trip(None))
    # no load before: the CT direction cannot be found
    write(out, 'place_external_no_load', two, rec_place((0, 11), [(a, b, {0: (f3, 0, 0), 1: (-f3, 0, 0)}, (0.8, 0.1))], load=(0, 0)), digs=trip(None))
    # three sides, the 11 kV one with a third of the load
    three = side_names(3)
    sp = (0.7, 0.3)
    write(out, 'place_three_sides_external', three, rec_place((0, 0, 11), [(a, b, {0: (f3, 0, 0), 1: (f3 * 0.3, 0, 0), 2: (-f3 * 1.3, 0, 0)}, (0.85, 0.7, 0.05))], split=sp), digs=trip(None))
    write(out, 'place_three_sides_internal', three, rec_place((0, 0, 11), [(a, b, {0: (f3 * 2, 0, 0), 1: (f3 * 0.8, 0, 0), 2: (0, 0, 0)}, (0.4, 0.3, 0.3))], split=sp), digs=trip(0.115))


def neutral(d, sides, m, extra=None, turned=False):
    """Current of a neutral CT that points into the winding: it brings back what the phases of these sides (A, primary) take out.
    extra: (from s, to s, A) of an earth fault inside the winding, fed through the neutral. turned: CT the wrong way round."""
    out = []
    for k in range(len(d[0])):
        i = -sum(d[3 * (m + j) + p][k] for j in sides for p in range(3))
        if extra and extra[0] <= k * DT < extra[1]:
            i += (extra[2] * complex(math.cos(W * k * DT), math.sin(W * k * DT))).real * math.sqrt(2)
        out.append(-i if turned else i)
    return out


def ref_records(out):
    """Neutral current channels, for the restricted earth fault check (87N / 64REF)."""
    ag = (pol(1000, -80), pol(1000, -80), pol(1000, -80))
    a, b = 0.1, 0.2
    low = lambda d, k: tuple(-x for x in d[:2]) + (k,)
    sig = lambda ref=None, dif=None, gnd=None, cb=None: [('87T TRIP', dif), ('64REF TRIP', ref), ('51N PICKUP', gnd and (gnd, b + 0.01)), ('51N TRIP', None), ('BUCHHOLZ TRIP', None), ('HV CB OPEN', cb), ('LV CB OPEN', cb)]
    hn, ln = [('HV NEUTRAL IN', 'N', 'A', 400, 1)], [('LV NEUTRAL IN', 'N', 'A', 1600, 1)]
    two = side_names(2)
    ext = rec_place((0, 11), [(a, b, {0: ag, 1: low(ag, 0)}, ((0.3, 1.0, 1.0), (0.8, 0.8, 0.95)))])
    write(out, 'ref_external_earth', two + hn, ext + [neutral(ext, (0,), 2)], digs=sig(gnd=0.115))
    write(out, 'ref_external_earth_neutral_inverted', two + hn, ext + [neutral(ext, (0,), 2, turned=True)], digs=sig(gnd=0.115))
    # one phase CT saturates in an external earth fault: the 3I0 of the phases is then wrong
    big = tuple(4 * x for x in ag)
    s = rec_place((0, 11), [(a, 0.3, {0: big, 1: low(big, 0)}, ((0.2, 1.0, 1.0), (0.8, 0.8, 0.95)))], dc=True)
    n = neutral(s, (0,), 2)
    s = rec_place((0, 11), [(a, 0.3, {0: big, 1: low(big, 0)}, ((0.2, 1.0, 1.0), (0.8, 0.8, 0.95)))], dc=True, sat=(0, 0, 30.0))
    write(out, 'ref_external_ct_saturation', two + hn, s + [n], digs=sig(gnd=0.115))
    # earth fault in the 132 kV wye winding close to the neutral: little current in the phases, much in the neutral
    lo = pol(150, -20)
    d = rec_place((0, 11), [(a, b, {0: (lo + pol(12, -80), pol(12, -80), pol(12, -80)), 1: (-lo, 0, 0)}, ((0.97, 1.0, 1.0), (0.98, 0.99, 1.0)))])
    nn = neutral(d, (0,), 2, (a, b, pol(1200, -82) + pol(72, -80)))
    write(out, 'ref_internal_earth_near_neutral', two + hn, d + [nn], digs=sig(ref=0.125, gnd=0.115, cb=0.195))
    # delta / wye: the earthed winding is on the 33 kV side
    x = (pol(900, -80), pol(900, -80), 0)
    e = rec_place((0, 11), [(a, b, {0: x, 1: tuple(-i for i in x[:2]) + (-pol(900, -80) * complex(math.cos(math.radians(330)), -math.sin(math.radians(330))),)}, ((0.9, 0.9, 1.0), (0.2, 1.0, 1.0)))])
    write(out, 'ref_delta_wye_external', two + ln, e + [neutral(e, (1,), 2)], digs=sig(gnd=0.115))
    y = pol(60, -80)
    e = rec_place((0, 11), [(a, b, {0: (lo + y, y, 0), 1: (-lo, 0, 0)}, ((0.98, 0.98, 1.0), (0.85, 1.0, 1.0)))])
    write(out, 'ref_delta_wye_internal', two + ln, e + [neutral(e, (1,), 2, (a, b, pol(2500, -110)))], digs=sig(ref=0.122, gnd=0.115, cb=0.195))
    # auto transformer 230/132 kV: one CT in the neutral of the common winding
    kv = (230e3, 132e3)
    auto = side_names(2, (230000, 132000), (800, 1200)) + [('COMMON NEUTRAL IN', 'N', 'A', 800, 1)]
    e = rec_place((0, 0), [(a, b, {0: ag, 1: low(ag, -pol(600, -80))}, ((0.3, 1.0, 1.0), (0.7, 1.0, 1.0)))], KV=kv)
    write(out, 'ref_auto_external', auto, e + [neutral(e, (0, 1), 2)], digs=sig(gnd=0.115))
    e = rec_place((0, 0), [(a, b, {0: ag, 1: (pol(700, -78), pol(700, -78), pol(500, -78))}, ((0.3, 1.0, 1.0), (0.3, 1.0, 1.0)))], KV=kv)
    write(out, 'ref_auto_internal', auto, e + [neutral(e, (0, 1), 2, (a, b, pol(3000, -80) + 3 * pol(500, -78) * kv[0] / kv[1] + pol(1500, -80)))], digs=sig(ref=0.122, dif=0.118, gnd=0.115, cb=0.195))


def rec_inrush_dip(dip):
    """An energisation that pulls the voltage of a weak network down by dip (pu); it comes back with the inrush."""
    d = rec_inrush(0.35)
    for k in range(len(d[0])):
        for p in range(3):
            if k * DT >= 0.1:
                d[p][k] *= 1 - dip * math.exp(-(k * DT - 0.1) / 0.3)
    return d


def rec_inrush_then_fault(t0=0.3, t1=0.4):
    """Energisation at 0.1 s, an A-B fault at t0 while the inrush still flows, the breaker opens at t1."""
    d = rec_inrush(0.35, seconds=0.9)
    for k in range(len(d[0])):
        t = k * DT
        for p in range(3):
            if t >= t1:
                d[3 + p][k] = 0.0
            elif t >= t0 and p < 2:
                d[p][k] *= 0.3
                d[3 + p][k] += (1 if p == 0 else -1) * 5000 * math.sqrt(2) * math.sin(W * t - 1.3)
    return d


def event_records(out):
    """Records with the whole row of events: pickup, block, trip, lockout, breakers."""
    names = ['87T PICKUP', '87T 2ND HARM BLOCK', '87T TRIP', 'BUCHHOLZ ALARM', 'BUCHHOLZ TRIP', '50/51 HV PICKUP', '50/51 HV TRIP', '50/51 LV PICKUP', '50/51 LV TRIP',
             'LV FEEDER TRIP', '86T LOCKOUT', 'HV CB OPEN', 'LV CB OPEN']
    ev = lambda q: [(nm, q.get(nm)) for nm in names]
    two = side_names(2)
    a, off, back = 0.1, {0: (0, 0, 0), 1: (0, 0, 0)}, (1.0, 1.0)
    f3 = pol(1500, -80)
    ab = {0: (pol(2200, -80), pol(2200, 100), 0), 1: (pol(700, -75), pol(700, 105), 0)}
    write(out, 'events_internal_87t_trip', two, rec_place((0, 11), [(a, 0.185, ab, ((0.98, 0.5, 0.45), (0.98, 0.5, 0.45))), (0.185, 1, off, back)]),
          digs=ev({'87T PICKUP': (0.108, 0.2), '87T TRIP': (0.118, 0.24), '50/51 HV PICKUP': (0.11, 0.2), '86T LOCKOUT': 0.124, 'HV CB OPEN': 0.185, 'LV CB OPEN': 0.182}))
    lo = pol(150, -20)
    write(out, 'events_buchholz_trip', two, rec_place((0, 11), [(a, 0.36, {0: (lo + pol(90, -85), pol(90, -85), 0), 1: (-lo, 0, 0)}, (0.99, 0.98)), (0.36, 1, off, back)], seconds=0.6),
          digs=ev({'BUCHHOLZ ALARM': 0.18, 'BUCHHOLZ TRIP': (0.29, 0.5), '86T LOCKOUT': 0.296, 'HV CB OPEN': 0.36, 'LV CB OPEN': 0.355}))
    write(out, 'events_external_feeder_trip', two, rec_place((0, 11), [(a, 0.24, {0: (f3, 0, 0), 1: (-f3, 0, 0)}, (0.8, 0.1))], seconds=0.5),
          digs=ev({'50/51 HV PICKUP': (0.113, 0.255), '50/51 LV PICKUP': (0.112, 0.255), 'LV FEEDER TRIP': (0.17, 0.27)}))
    write(out, 'events_external_backup_trip', two, rec_place((0, 11), [(a, 0.56, {0: (f3, 0, 0), 1: (-f3, 0, 0)}, (0.8, 0.1)), (0.56, 1, off, (1.0, 0.0))], seconds=0.8),
          digs=ev({'50/51 HV PICKUP': (0.113, 0.575), '50/51 LV PICKUP': (0.112, 0.575), '50/51 LV TRIP': (0.5, 0.6), 'LV CB OPEN': 0.56}))
    write(out, 'events_external_unwanted_trip', two, rec_place((0, 11), [(a, 0.205, {0: (f3 * 2, 0, 0), 1: (-f3 * 2, 0, 0)}, (0.7, 0.05)), (0.205, 1, off, back)], sat=(1, 0, 8.0), dc=True),
          digs=ev({'87T PICKUP': (0.118, 0.215), '87T TRIP': (0.135, 0.25), '50/51 HV PICKUP': (0.112, 0.215), '50/51 LV PICKUP': (0.112, 0.215), '86T LOCKOUT': 0.141, 'HV CB OPEN': 0.205, 'LV CB OPEN': 0.2}))
    write(out, 'events_inrush_then_fault', VCH + HV, rec_inrush_then_fault(),
          digs=ev({'87T 2ND HARM BLOCK': (0.112, 0.309), '87T PICKUP': (0.11, 0.41), '87T TRIP': (0.324, 0.45), '50/51 HV PICKUP': (0.311, 0.41), '86T LOCKOUT': 0.33, 'HV CB OPEN': 0.4}))
    write(out, 'events_inrush_voltage_dip', VCH + HV, rec_inrush_dip(0.2), digs=ev({'87T 2ND HARM BLOCK': (0.112, 0.9), '87T PICKUP': (0.11, 0.6)}))
    write(out, 'events_saturated_small_dip', VCH + HV, rec_fault(dc=True, saturate=True, t1=0.3, amps=8000.0, dip=0.1, opens=True),
          digs=ev({'87T 2ND HARM BLOCK': (0.13, 0.2), '50/51 HV PICKUP': (0.112, 0.31), '50/51 HV TRIP': (0.24, 0.32), '86T LOCKOUT': 0.246, 'HV CB OPEN': 0.298}))
    d = rec_load()
    for k in range(len(d[0])):
        for p in range(3):
            if k * DT >= a:
                d[3 + p][k] = 0.0
    write(out, 'events_load_switched_off', VCH + HV, d, digs=ev({'HV CB OPEN': 0.098}))


def main(out):
    os.makedirs(out, exist_ok=True)
    # relay and breaker signals: 87T with its 2nd and 5th harmonic block, over-excitation (24), overcurrent (50/51), breaker
    sig = lambda dif=None, h2=None, h5=None, vf=None, oc=None, pk=None, cb=None: [
        ('87T TRIP', dif), ('87T 2ND HARM BLOCK', h2), ('87T 5TH HARM BLOCK', h5), ('24 V/F ALARM', vf), ('50/51 HV PICKUP', pk), ('50/51 HV TRIP', oc), ('HV CB OPEN', cb)]
    write(out, 'inrush', VCH + HV, rec_inrush(0.35), digs=sig(h2=(0.115, 0.9), cb=(0.0, 0.1)))
    write(out, 'inrush_low_2nd_harmonic', VCH + HV, rec_inrush_low_h2(), digs=sig(cb=(0.0, 0.1)))
    write(out, 'inrush_short', VCH + HV, rec_inrush_short(0.01), digs=sig(h2=(0.115, 0.14), cb=(0.0, 0.1)))
    write(out, 'inrush_slow', VCH + HV, rec_inrush(1.0, (0.6, -0.7, 0.1), 2.0), digs=sig(h2=(0.115, 1.8), cb=(0.0, 0.1)))
    write(out, 'sympathetic', VCH + HV, rec_sympathetic(), digs=sig(h2=(0.115, 1.0)))
    write(out, 'overexcitation', VCH + HV, rec_overexcitation(), digs=sig(h5=0.02, vf=0.1))
    write(out, 'fault', VCH + HV, rec_fault(), digs=sig(pk=(0.112, 0.21), oc=(0.15, 0.22), cb=0.198))
    write(out, 'fault_dc', VCH + HV, rec_fault(dc=True), digs=sig(pk=(0.112, 0.21), oc=(0.15, 0.22), cb=0.198))
    write(out, 'fault_ct_saturation', VCH + HV, rec_fault(dc=True, saturate=True, t1=0.3, amps=8000.0), digs=sig(pk=(0.112, 0.31), oc=(0.24, 0.32), cb=0.298))
    write(out, 'load', VCH + HV, rec_load(), digs=sig())
    write(out, 'inrush_hv_lv', VCH + HV + LV, rec_two_windings(), digs=sig(h2=(0.115, 0.9), cb=(0.0, 0.1)))
    two_side_records(out)
    place_records(out)
    ref_records(out)
    event_records(out)
    print('records written to', out)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'records')
