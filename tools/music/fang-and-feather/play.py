"""Cyclic multitrack renderer. Wet returns, drum ducking and compressors all see the seam."""
import math
import argparse
import runpy
import time
import numpy as np
from scipy import signal, ndimage
from chart import GROUP, HERE, OUT, PERCUSSION
from common import true_peak, lufs, master, write_wav_float
import osc
import voice
from voice import RATE, amp, filters, frames

# Peak short-window RMS before the mix bus. The score automates parts around these points.
BASE = dict(Kit=-19.2, Hands=-27.7, Bass=-20.1, Bed=-28.7, Strings=-26.8, Keys=-26.6,
            Line=-18.6, Answer=-24., Air=-25.)
PARTS = dict(kick=.7,snare=-2.2,tom=-5,rack=-5,break_=-5,rough=-5,snap=-6,big=5,bassdrum=3,
             hat=-4,seed=-7,sand=-6,sizzle=-4,loose=-4,ride=-5,pedal=-4,crash=-1,wave=-4,
             bell=-2,iron=-1,tip=-2,heel=-2,clay=-1,bass=-.6,pipe=-1,lute=-1,vibes=-1,
             cither=-1.8,tenor=-.35,sax=-1.2,fiddle=-1.3,harpblow=-2.7,wine=2.,bow=2.3)
PARTS['break'] = PARTS.pop('break_')
ROOM = dict(Kit=-23, Hands=-17, Bass=-80, Bed=-13, Strings=-14, Keys=-14, Line=-10, Answer=-11, Air=-10)
LO = dict(Kit=29,Hands=136,Bass=26,Bed=151,Strings=122,Keys=115,Line=149,Answer=169,Air=42)
HI = dict(Kit=17100,Hands=15480,Bass=5440,Bed=8000,Strings=10800,Keys=11700,Line=9850,Answer=8730,Air=13100)


def db(n):
    return float(20*np.log10(max(1.e-10,n)))


def rms(wave):
    return float(np.mean(wave**2)**.5)


def wrap(into, x, at, gain=1):
    """Add at an arbitrary offset in a channel. Carry both early picks and ringing tails."""
    size = len(into)
    at %= size
    end = min(size-at,len(x))
    into[at:at+end] += x[:end]*gain
    if end < len(x):
        wrap(into, x[end:], 0, gain)


def circ_filter(x, lo=0, hi=0):
    a = min(6600,x.shape[-1])
    return filters(np.concatenate([x[..., -a:], x],axis=-1),lo,hi)[..., a:]


def peak_eq(x, freq, gain, q=1.):
    w = 2*np.pi*freq/RATE
    a = np.sin(w)/(2*q)
    k = 10.**(gain/40.)
    m = -2*np.cos(w)
    b = np.array([1+a*k,m,1-a*k],dtype='f')
    d = np.array([1+a/k,m,1-a/k],dtype='f')
    return signal.lfilter(b,d,np.concatenate([x[...,-1900:], x],axis=-1))[...,1900:]


def smooth(w, ms):
    steps = max(2,round(ms*RATE*.001))
    return ndimage.uniform_filter1d(w,size=steps,mode='wrap')


def envelope(x, ms):
    energy = np.mean(x*x,axis=0,dtype='f')
    return np.sqrt(np.maximum(1e-13,smooth(energy,ms)))


def glue(x, threshold, ratio, attack, release):
    # Work in short blocks to keep a long loop inexpensive to render.
    n = x.shape[1]
    power = envelope(x,14)[::128]
    gain = np.maximum(0,(20*np.log10(power)-threshold)*(1-1/ratio))
    fast = math.exp(-128/(.001*RATE*attack))
    slow = math.exp(-128/(.001*RATE*release))
    last = 0.
    out = np.zeros_like(gain)
    for i in range(-min(640,len(out)),len(out)):
        a = fast if gain[i]>last else slow
        last = float(gain[i])*(1-a)+last*a
        out[i] = last
    return x * np.exp2(-np.interp(np.arange(n,dtype='f')/128,np.arange(len(gain)+1),np.r_[out,out[:1]])/6.021).astype('f')


def plate(wave, decay, seed, warm):
    """Dense stereo tail and hand-spaced early reflections. Fold the tail under the first bar."""
    rng = np.random.default_rng(seed)
    t = voice.tvec(decay)
    length = wave.shape[1]
    out = np.empty_like(wave)
    for i in range(2):
        early = [(19, .32), (31, -.39), (46, .22), (80,-.17), (117,.13)]
        ir = filters(rng.normal(size=len(t)),205,5480 if warm else 7620)
        ir *= np.exp(-6.7*t/decay)*np.clip((t-.019)*43,0,1)
        ir /= np.sqrt(np.sum(ir**2))
        for pos,g in early:
            ir[frames(.001*(pos+rng.uniform(-4,4)))] += g
        source = wave[i]*.66+wave[1-i]*.34
        tail = signal.oaconvolve(source,ir)
        out[i] = tail[:length]
        wrap(out[i],tail[length:],0)
    return circ_filter(out,204,6740)


def echo(x, dt, mix, feedback, lo=0):
    out = np.zeros_like(x)
    repeats = circ_filter(x, max(lo,343),4230)
    gain = amp(mix)
    for i in range(1,5):
        d = round(dt*i*RATE)
        for side in range(2):
            weight = 1. if side == i%2 else .41
            out[side] += np.roll(repeats[(i+side)%2],d)*(gain*weight)
        gain *= feedback
    return out


def speak(sc, e):
    """Waveform and position of the performed downbeat inside it."""
    k = e.key
    d = e.length*sc.s
    rr = e.rr%6
    if k in ('kick','snare'):
        return osc.kit(sc.kit,k,rr), 0.
    if k in voice.PATCH:
        return voice.drum(k,e.vel,rr,e.cents), .002
    if k in osc.EFFECTS:
        return osc.fx(k,d,e.rr+sc.seed),0.
    if k in osc.BASSES:
        return osc.low(k,e.note,d,e.vel,rr,e.bend),.002
    if k in osc.KEYS:
        return osc.wide(k,e.note,d,e.vel,rr,e.bend), .006
    return voice.perform(k,e.note,d,e.vel,rr,e.bend,e.legato,e.cents)


def layer(sc, e, bus, pos):
    x, ahead = speak(sc,e)
    at = frames(pos*sc.s-ahead)
    pluck = e.key in voice.PLUCK
    db_vel = (e.vel-100) * (.295 if e.key in ('kick','snare') and e.vel<88 else .19 if pluck or e.key in PERCUSSION else .128)
    gain = amp(BASE[e.group]+PARTS.get(e.key,0)+db_vel+e.db)
    pan = np.clip(e.pan,-1,1)*np.pi*.25
    # Constant power, unity on each channel at centre.
    wrap(bus[0],x,at,gain*(math.cos(pan)-math.sin(pan)))
    wrap(bus[1],x,at,gain*(math.cos(pan)+math.sin(pan)))


def sidechain(sc, events, size, offset):
    reduction = np.zeros(size,dtype='f')
    for e in events:
        if e.key != 'kick':
            continue
        pos = frames((e.pos-offset)*sc.s)
        dt = min(sc.s*2.15,.22)
        key = np.interp(np.arange(frames(dt))/RATE,[0,.008,.035,dt*.63,dt],[0,1,.86,.27,0])
        wrap(reduction,key,pos-frames(.007), min(1,e.vel/109))
    return np.clip(reduction,0,1)


def printmix(sc, start=0, count=None, folder=None, verbose=False):
    begin = time.time()
    size = frames((count or sc.bars)*16*sc.s)
    audio = np.zeros((2,size),dtype='f')
    room = np.zeros_like(audio)
    trail = np.zeros_like(audio)
    events = [e for e in sc.events if count is None or start*16-.12 <= e.pos < (start+count)*16-.12]
    space = sc.mix.get('space',0)
    depth = sc.mix.get('pump',1.)
    pump = sidechain(sc,events,size,start*16)
    for name in GROUP:
        bus = np.zeros_like(audio)
        own = [e for e in events if e.group==name]
        if not own:
            continue
        for e in own:
            layer(sc,e,bus,e.pos-start*16)
        assert np.isfinite(bus).all(), name
        bus = circ_filter(bus,LO[name],HI[name])
        if name == 'Kit':
            bus = peak_eq(bus,310,-1.7)
            bus = peak_eq(bus,80,.97)
            bus = glue(bus,-19,2.1,14,92)
            bus = .81*bus+.19*np.tanh(2.16*bus)
        if name == 'Bass':
            bus = peak_eq(bus,157,-1.4)
            bus *= 1.-.52*depth*pump
        if name == 'Hands':
            bus = glue(bus,-23,2,7,88)
            bus = peak_eq(bus,8540,-1.1)
        if name in ('Strings','Keys','Bed'):
            if name == 'Bed':
                # Independent short chorus delays with opposite stereo motion.
                depth_ms = 1.65
                for ch, speed in enumerate((.47,.31)):
                    ix = np.arange(size,dtype='f')
                    periods = max(1, round(speed*size/RATE))
                    points = ix - RATE*.001*(17+5*ch+depth_ms*np.sin(ix*(2*np.pi*periods/size)+ch))
                    ip = points.astype('i')
                    ip[points < 0] -= 1
                    f = (points-ip).astype('f')
                    bus[ch] = .75*bus[ch]+(.53 if ch else -.53)*(bus[ch,ip]*(1-f)+bus[ch,ip+1]*f)
            bus = peak_eq(bus,322,-1.6)
            bus = peak_eq(bus,2650,-1.4)
            bus *= 1.-(.34 if name=='Bed' else .17)*depth*pump
        if name in ('Answer','Line'):
            bus = peak_eq(bus,2370,-1.85)
            bus = peak_eq(bus,3740,-1.07,1.31)
            bus = glue(bus,-21 if name=='Line' else -24,2.5,12,94)
            # Controlled width around the centre with a quiet decorrelated early reflection.
            halo = circ_filter(bus,366,5890)
            bus[0] += .113*np.roll(halo[1],frames(.0143))
            bus[1] += .121*np.roll(halo[0],frames(.0186))
        bus *= amp(sc.mix.get(name,0))
        if name=='Line' or name=='Answer':
            trail += echo(bus,sc.s*(3 if name=='Line' else 5),
                          sc.mix.get('echo',-14)-(0 if name=='Line' else 2),.48)
        if name=='Strings':
            trail += echo(bus, sc.s*3, -21, .37)
        room += bus*amp(ROOM[name]+space)
        audio += bus
        if folder:
            write_wav_float(str(folder/(name+'.wav')),RATE,bus)
        if verbose:
            print(name, len(own), 'rms',round(db(rms(bus)),1),'peak',round(db(np.max(np.abs(bus))),1),round(time.time()-begin,1), flush=True)
    room += trail*.37
    wet = plate(room,sc.mix.get('hall',1.72),sc.seed,sc.level < -16.5)
    wet += trail
    wet *= 1-.22*pump
    audio += wet
    if folder:
        write_wav_float(str(folder/'Space.wav'),RATE,wet)
    if verbose:
        print('Total',round(db(rms(audio)),1),round(db(np.max(np.abs(audio))),1),'wall',round(time.time()-begin,1),flush=True)
    return peak_eq(circ_filter(audio,23,19000), 2660, -.62)


def circular_master(wave, target):
    # Process the join like the interior of a song, including the limiter lookahead.
    n = min(frames(2.5),wave.shape[1])
    padded = np.concatenate([wave[:,-n:],wave,wave[:,:n]],axis=1)
    w, _ = master(padded,RATE,target_lufs=target,tp_ceiling_db=-2.21,fade_out_s=.2)
    w = w[:,n:-n].copy()
    w *= amp(min(target-lufs(w,RATE),-2.16-db(true_peak(w))))
    return w


def load(key):
    return runpy.run_path(str(HERE/(key+'.py')))['score']


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('song')
    parser.add_argument('--start', type=int, default=0)
    parser.add_argument('--count', type=int)
    args = parser.parse_args()
    sc = load(args.song)
    folder = OUT / 'sketches'
    folder.mkdir(exist_ok=True,parents=True)
    file = folder / f'{args.song}-{args.start}-v{len(list(folder.glob(args.song+"-*.wav")))+1}.wav'
    w = printmix(sc, args.start, args.count, verbose=True)
    y = circular_master(w,sc.level)
    write_wav_float(str(file),RATE,y)
    print(file, round(lufs(y,RATE),2),round(db(true_peak(y)),2))
