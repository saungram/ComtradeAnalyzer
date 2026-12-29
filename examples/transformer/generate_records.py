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
    """digs: relay signals as (name, time in s when it comes, or None)."""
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
            vals = ",".join([str(int(round(ch[k] / 0.01))) for ch in data] + ['1' if t is not None and k * DT >= t else '0' for _, t in digs])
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


def rec_fault(dc=False, saturate=False, t0=0.1, t1=0.2, amps=5000.0):
    """A-B fault fed through the transformer. dc: full DC offset. saturate: the phase A CT saturates."""
    n = int(0.5 * FS)
    d = blank(n, 6)
    flux, limit = 0.0, 6.0
    for k in range(n):
        t = k * DT
        on = t0 <= t < t1
        for p in range(3):
            d[p][k] = volt(t, p, 0.3 if (p < 2 and on) else 1.0)
            i = load(t, p)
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
    write(out, 'two_sides_through_fault', named, rec_two_sides(11, 'through'))
    write(out, 'two_sides_internal_fault', named, rec_two_sides(1, 'internal'))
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


def rec_place(clocks, stages, load=(150.0, -20.0), split=(1.0, 0.0), away=(), sat=None, dc=False, seconds=0.4, dead=()):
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


def side_names(m):
    out = []
    for unit, sec, pri in (('V', 110, (132000, 33000, 11000)), ('A', 1, (400, 1600, 3000))):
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


def main(out):
    os.makedirs(out, exist_ok=True)
    write(out, 'inrush', VCH + HV, rec_inrush(0.35))
    write(out, 'inrush_slow', VCH + HV, rec_inrush(1.0, (0.6, -0.7, 0.1), 2.0))
    write(out, 'sympathetic', VCH + HV, rec_sympathetic())
    write(out, 'overexcitation', VCH + HV, rec_overexcitation())
    write(out, 'fault', VCH + HV, rec_fault())
    write(out, 'fault_dc', VCH + HV, rec_fault(dc=True))
    write(out, 'fault_ct_saturation', VCH + HV, rec_fault(dc=True, saturate=True, t1=0.3, amps=8000.0))
    write(out, 'load', VCH + HV, rec_load())
    write(out, 'inrush_hv_lv', VCH + HV + LV, rec_two_windings())
    two_side_records(out)
    place_records(out)
    print('records written to', out)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'records')
