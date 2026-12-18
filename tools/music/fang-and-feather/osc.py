"""Oscillators and envelopes designed for the record. All pitched parts follow the score."""
from functools import lru_cache
import math

import numpy as np
from scipy import signal
from instruments import strongest
from voice import RATE, TWOPI, drum, fade, filters, frames, hz, tvec

BASSES = ('round','rubber','growl','buzz','pick','swellbass','rolling','oak')
KEYS = ('chord','ember','bloom','roar','brass','cloud','wavelet','chop','chordcut','tines','halo','beam','pulse','hymn','veil','grit','grind')
EFFECTS = ('takeoff','sigh','thunder','birds','shimmer','airfall','smoke','slapback','stop')
KITS = {
    # Low pitch, thump decay, snare pitch, snare, alternate head, drive
    'reel':   (53, .119, 191, 'rough', 'boxmid', 1.52),
    'jungle': (49, .107, 215, 'snap', 'break', 1.9),
    'rock':   (51, .132, 175, 'rough', 'slap', 2.4),
    'dust':   (55, .128, 222, 'break', 'boxtop', 1.9),
    'pulse':  (48, .173, 183, 'slap', 'snap', 1.78),
    'smoke':  (47, .174, 167, 'wire', 'rough', 2.1),
    'dance':  (51, .142, 194, 'break', 'slap', 1.79),
    'wood':   (62, .12, 208, 'boxtop', 'rim', 1.1),
    'chill':  (51, .146, 188, 'boxmid', 'stick', .8),
    'brass':  (53, .121, 186, 'snap', 'rough', 2.05),
}


def unity(x, win=.076):
    return (x/strongest(x,win)[0]).astype('f')


def cat(w, part, gain=1, late=0):
    pos = frames(late)
    n = min(len(w)-pos, len(part))
    w[pos:pos+n] += part[:n]*gain


@lru_cache(maxsize=256)
def kit(name, part, rr):
    """Layer air, tuned drum head and a performed stick attack."""
    freq, ring, crack, head, alt, grit = KITS[name]
    rng = np.random.default_rng(rr+395)
    if part == 'kick':
        t = tvec(ring*2.35)
        freq *= 1 + .003*rng.normal()
        phase = TWOPI*(t*freq+2.03*(1-np.exp(-t/.015))+.4*(1-np.exp(-t/.003)))
        env = np.exp(-t/ring*1.72)
        body = np.sin(phase)+(.14+.34*np.exp(-t/.017))*np.sin(2*phase-.31)+.17*np.sin(3*phase-.44)
        x = np.tanh(body*env*grit)
        x += .11*filters(rng.normal(size=len(t)),850,6000)*np.exp(-t/.009)
        cat(x, drum('bassdrum',94,rr,230), .133)
        cat(x, drum('boxlow',103,rr,-145), .117)
        if name in ('chill','wood'):
            x = filters(x, 0, 1700)
        return unity(fade(filters(x,28), .00056, .075))
    t = tvec(.36)
    crack += rng.normal()*2
    phase = TWOPI*(t*crack+.83*(1-np.exp(-t/.017)))
    shell = (np.sin(phase)+.45*np.sin(1.81*phase+.3))*np.exp(-t/.052)
    noise = rng.normal(size=len(t))
    x = .86*shell + filters(noise, 1650, 11600)*.62*np.exp(-t/.077)
    x += .27*filters(noise, 430, 4420)*np.exp(-t/.105)
    cat(x, drum(head,101+rr%3,rr), .49)
    cat(x, drum(alt,94,rr,-205), .19, .0063)
    if name in ('pulse','rock','brass','dance'):
        # Closely spaced splashes open the attack outward.
        for start in (.002, .009, .014, .022):
            cat(x, filters(noise, 880, 7500)*np.exp(-t/.012), .37, start)
    if name in ('chill','wood'):
        x *= .4
        cat(x, drum('boxtop', 98, rr), .34)
    x = np.tanh(x*grit*.58)
    return unity(fade(filters(x, 123, 15400), .00055, .079))


def pitched_phase(t, f, bend, rr, wobble, depth=.08):
    speed = np.ones_like(t)
    if bend:
        amount = max(.029,min(.124,(t[-1]-.041)*.22))
        speed *= np.exp2(bend/12*np.maximum(0,1-t/amount)**1.85)
    if wobble:
        speed += depth/17.31*np.sin(TWOPI*wobble*t+rr*.66)*np.minimum(1,t/.35)
    return TWOPI*f*np.cumsum(speed)/RATE


def low(key, note, dur, vel, rr, bend):
    f = hz(note)
    t = tvec(dur+.083)
    p = pitched_phase(t, f, bend, rr, 0) + .24*(1-np.exp(-t/.009))
    # A stable mono fundamental survives even the most detuned treble layers.
    hit = np.exp(-t/.033)
    sub = np.sin(p)
    bright = vel/127
    front = .27+.73*np.exp(-t/.208)
    if key in ('rolling','swellbass','growl'):
        rot = (.37+rr*.29+np.sin(t*5+rr)*.62)
        pr = (p*.985+rot, p*1.016-.44)
        side = 0
        for h in range(2, 14):
            side += (np.sin(h*pr[0])+np.sin(h*pr[1]))/h
        if key == 'growl':
            side += np.sin(3*p+(.71+1.86*np.exp(-t/.092))*np.sin(2*p+rot))*.9
        mix = {'swellbass': .24, 'rolling': .39, 'growl': .625}[key]
        x = sub*1.04+side*mix*(.82+.18*front)
        x = np.tanh(x*(1.55 if key=='growl' else 1.28))
    elif key in ('buzz', 'rubber', 'pick'):
        env = np.exp(-t/(.145 if key=='pick' else .091))
        k = (.51 if key=='buzz' else .084)+(.9+bright)*env
        grow = np.sin(p*2.001 + k*np.sin(p*2.003+.27))
        x = sub + .17*np.sin(2*p+.31)+(.29+.27*front)*grow + .12*hit*np.sin(8.99*p)
        if key == 'pick':
            x += .31*np.sin(3*p-.184)+.19*env*np.sin(5.02*p+.44)
            cat(x, drum('rim', 56, rr, seconds=.041), .054)
        x = np.tanh(x*(1.7 if key=='buzz' else 1.28))*(.71+.29*front)
    else:
        x = sub + .21*np.sin(p*2.0+.12)*front + (.108+hit*.33)*np.sin(p*3.001-.19)
        if key == 'oak':
            x += .24*np.sin(2*p+.38)+np.sin(p*5.012-.2)*(.19+.28*hit)*front
            x *= np.exp(-t/.78)
        else:
            x *= .78+.22*front
    return unity(fade(filters(x,25,3600), .009 if key=='swellbass' else .003, .079))


def wide(key, note, dur, vel, rr, bend):
    """Analog ensemble, struck tines and a vocal-sounding monophonic lead."""
    if key in ('hymn','veil','grit','grind'):
        return pressure(key, note, dur, vel, rr, bend)
    f = hz(note)
    pad = key in ('cloud','halo','bloom','chord')
    plk = key in ('ember','chop','chordcut','tines','pulse')
    tail = (.37 if pad else .198 if plk else .109)
    t = tvec(dur+tail)
    seed = rr*.83+note*.29
    p = pitched_phase(t, f, bend, rr, 4.93 if not plk else 0, .048 if pad else .096)
    start = min(.38*dur, .129) if pad else .004 if plk else .013
    attack = np.exp(-t/(.112 if plk else .223))
    # A low-passed unison saw stack with slow beating. Keep the highest partial below Nyquist.
    if key in ('ember','tines','wavelet','halo'):
        amount = {'ember':1.32,'tines':.89,'wavelet':.32,'halo':.48}[key]
        ratio = 3.004 if key=='ember' else 1.9982
        fm = attack*amount*(vel/102)*np.sin(p*ratio)
        x = np.sin(p+fm+.07*np.sin(3*p)) + .3*np.sin(2.005*p-.27)
        if key == 'tines':
            x += .24*attack*np.sin(p*5.031+.24)
        if key == 'wavelet':
            x += .42*np.sin(.991*p+.4)+.3*np.sin(p*3.003)+.31*np.sin(p*2.991)
        if key == 'halo':
            x += .42*np.sin(.501*p+seed)+.16*np.sin(p*.991+seed)
    else:
        parts = min(19, int(16050/f))
        q = p*(.991 if key in ('roar','beam') else .995) + seed
        r = p*1.006 - .6*seed
        x = 1.31*np.sin(p) + .46*np.sin(q) + .49*np.sin(r)
        for h in range(2, parts+1):
            # Gentle sweeps in the pad and a short falling cutoff on stabs.
            a = (1 if h%2 else .56) / h**1.14
            x += a*(np.sin(h*q)+np.sin(h*r)+.91*np.sin(h*p))
        if key in ('brass','roar'):
            x += .26*np.sin(.5*p+.54)
            x = np.tanh(x*1.07)*1.3
        if key == 'pulse':
            x += np.sin(p*1.998)*.33
        if key in ('bloom','cloud'):
            x = filters(x,100,1640 if key=='bloom' else 821)
        elif key in ('chordcut','chop','chord'):
            x = filters(x,0,2900)
    if plk:
        x *= .09+.91*np.exp(-t/(.143 if key in ('chordcut','pulse') else .33))
    elif pad:
        x *= .82+.18*np.sin(t*2.71+seed)
    elif key == 'brass':
        x *= .68+.32*attack
    return unity(fade(x.astype('f'), start, tail))


def fx(key, length, seed):
    rng = np.random.default_rng(seed+415)
    length = max(length,.08)
    t = tvec(length)
    noise = rng.normal(size=len(t))
    u = t/length
    air = filters(noise, 540, 7700)
    if key == 'thunder':
        p = TWOPI*(29*t+5*(1-np.exp(-t/.09)))
        x = (.86*np.sin(p)+.37*np.sin(2*p)+.14*filters(noise,83,1481)+.14*air)*np.exp(-u*4.4)
        cat(x,drum('big',116,seed,-420),.23)
    elif key == 'birds':
        x = 0.
        for a,b in [(.15,2371),(.48,1810),(.62,2222)]:
            p = b*(t+length*.1*(u-a)**2)
            x += np.sin(TWOPI*p+1.17*np.sin(99*t))*np.exp(-((u-a)*29)**2)
        x += .027*air
    elif key in ('airfall','sigh','smoke','shimmer'):
        x = (air*.39 + filters(noise,358,1254))*np.exp(-u*3.56)
        if key == 'shimmer':
            x += .087*np.sin(TWOPI*t*(2829+47*u))*np.exp(-u*3)
        if key == 'smoke':
            x = filters(x,0,1280)
        if key == 'sigh':
            x = x[::-1].copy()
    else:
        x = (.29*air+.41*filters(noise,291,1700))
        p = 137.5*length*(2**(3*u)-1)/(3*math.log(2))
        if key == 'takeoff':
            x += .079*np.sin(TWOPI*p)+.034*np.sin(TWOPI*1.997*p)
        x *= u**2.88
        if key == 'stop':
            x = x[::-1].copy()
    return unity(fade(x, .014, .031))


def pressure(key, note, dur, vel, rr, bend):
    """An overdriven psaltery, its plucked relative, and a formant choir."""
    from voice import perform
    f = hz(note)
    sustain = key in ('veil','hymn')
    t = tvec(dur+(.42 if sustain else .095))
    p = pitched_phase(t, f, bend, rr, 4.81 if sustain else 5.57,.087)
    if sustain:
        breath = np.random.default_rng(rr+note*13).normal(size=len(t))
        # Two vowel colours. Drift the formants as pitch and breath change.
        x = np.zeros_like(t)
        vowels = [(535,100,1.),(925,126,.64),(2390,210,.26),(3268,230,.12)] if key=='veil' else [
            (782,157,1.),(1140,133,.77),(2581,235,.41),(3410,260,.12)]
        for k in range(1,min(55,int(5400/f))):
            a = sum(weight/(1+((k*f-centre)/width)**2) for centre,width,weight in vowels)
            if a < .053:
                continue
            q = p*k
            x += (a/math.sqrt(k))*(np.sin(q+rr)+.56*np.sin(q*.9913+1.23)+.69*np.sin(q*1.0131+2.47))
        x += .061*filters(breath,1410,4110)
        x *= 1+.17*np.sin(3.83*t+rr)
        return unity(fade(x.astype('f'),min(dur*.42,.23),.406))
    # Finger noise and grain follow the pitch of the string. The steady core
    # supplies the body before the slow bow transient blooms.
    primary, _ = perform('lute',note,dur+.28,vel,rr,bend,False,rr-2)
    fifth, _ = perform('lute',note+7,dur+.28,vel-9,rr+1,bend,True,3-rr)
    raw = .23*np.sin(p)+.09*np.sin(1.997*p+rr)+.095*np.sin(2.993*p+rr*.45)
    cat(raw,primary,1.17)
    cat(raw,fifth,.65,.005)
    if key=='grind':
        x, _ = perform('fiddle',note+12,dur+.23,vel,rr,bend,False,rr-2)
        cat(raw,x,.37,.017)
    # A two-stage soft clip, with the lows trimmed before the second stage.
    drive = filters(raw,141,8760)
    drive += .56*filters(raw,1475,4240)
    warm = np.tanh(2.19*drive + .13)
    pushed = np.tanh(2.1*filters(warm,111,5890))
    pushed = filters(pushed,78,4110,4)
    pushed += .41*filters(pushed,849,1530)
    # Damped cab and narrow upper-mid whistle cut.
    b, a = signal.iirnotch(3545,1.94,RATE)
    pushed = signal.lfilter(b, a,pushed).astype('f')
    if key=='grit':
        pushed *= .28+.72*np.exp(-t/.098)
    return unity(fade(pushed,.003,.071))
