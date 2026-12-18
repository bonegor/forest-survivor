"""Short tells for enemies, crises, discoveries and passage through a gate."""
from materials import *


def horn(t, at, hz, duration, level, bend=.93):
    # A single held Bb on a bugle. Lengthen the bore for the larger calls.
    t.play(('s3263', 5.412), at, level-1, hz/465, duration, lo=53, hi=1450,
           att=min(.071, duration*.22), rel=duration*.51, bend=bend)
    t.modes(at+.007, level-5, duration*.73, hz*1.013, [1,2.01,2.992,4.01,5.02,6.03],
            drop=-.037, rise=min(.064, duration*.22))
    t.air(at, level-6, duration, hz*2.7, hz*.79, .29, .66)


def drum(t, at, hz, level=0):
    t.play(THUD, at, level, hz/226, .211, hi=1670)
    t.thump(at+.003, level, hz, .247)
    t.play(LEATHER, at+.006, level-7, hz/146, .131)


def ring(t, at, hz, level, dur=.72):
    t.modes(at, level, dur, hz, [1, 2.013, 2.678, 4.12, 5.294, 6.739])
    t.play(('Glass4', 50.07), at, level-6, hz/1527, dur*.69, hi=6920, att=.004)


BOSSES = 'boneking butcher lich demonlord pharaoh frostgiant thornqueen pitlord unknown'.split()


def herald(t, k):
    # All bosses answer the same low pair of horns in a different material.
    drum(t, .003, 116)
    horn(t, 0, 113, 1.123, -6.1, .53)
    horn(t, .029, 169, .796, -8, .68)
    t.play(('Explosions0', .041), .003, -3, .46, .856, hi=1942)
    t.play(THUNDER, .108, -5, .51, 1.231, hi=1754, att=.113)
    if k == 'boneking':
        t.play(CRACK, .055, 0, .66, .262)
        t.play(PLATE, .073, -3, .46, .472)
        for i in range(3):
            t.play(WOOD, .168+.102*i, -2-2*i, .83+i*.23, .157, alt=i)
    elif k == 'butcher':
        t.play(SWIPE, .005, 0, .41, .364, peak=.092)
        t.play(FORGE, .142, 1, .53, .544)
        t.play(BRANCH, .144, -2, .68, .252)
        t.play(CHAIN, .168, -7, .61, .361)
    elif k == 'lich':
        t.play(WHISK, 0, -3, .42, .334, reverse=True)
        for ratio in [1.01, .991]:
            t.play(CRYSTAL, .21, -6, .48*ratio, .926, att=.033)
        t.air(.081, -8, .97, 685, 2143, .36)
    elif k == 'demonlord':
        t.play(THUNDER, .003, -3, .56, .94)
        t.play(FIRE, .118, -4, .68, .902, att=.105)
        horn(t, .29, 61.74, 1.07, -3, .67)
    elif k == 'pharaoh':
        t.play(STONE, .045, -3, .45, .437, reverse=True)
        t.play(CHAIN, .066, -6, .99, .391)
        for i, f in enumerate((440, 466, 554, 660)):
            ring(t, .057+.076*i, f, -9)
    elif k == 'frostgiant':
        t.play(SPLIT, .004, -1, .49, .297)
        t.play(BREAK, .197, -3, .44, .327)
        for i, f in enumerate((1568, 1175, 880, 587)):
            ring(t, .011+.051*i, f, -10)
        drum(t, .225, 88, 1)
    elif k == 'thornqueen':
        t.play(FOLIAGE, .01, -2, .67, .446)
        for i in range(3):
            t.play(BRANCH, .112*i, -1-i, 1.19-.24*i, .216, alt=i)
            t.modes(.117*i, -11, .623, 856-109*i, [1,1.013,2.02], drop=.071)
    elif k == 'pitlord':
        for i in range(3):
            t.play(FORGE, .163*i, -4, .45-i*.05, .308, alt=i)
            t.play(RUBBLE, .16*i, -2-i, .61, .297, alt=i)
            drum(t, .163*i, 138-18*i, -4)
        t.play(BRONZE, .316, -6, .48, .783)
    else:
        t.play(THUNDER, 0, -4, .58, 1.14)
        t.play(CHAIN, .043, -4, .77, .412)
    t.space(.81, -9)
    return t.finish(-17.7, .138, .636)


def threat(t, k):
    if k == 'warnring':
        for i, f in enumerate([690,470]):
            drum(t, i*.32, 132, 0)
            t.play(WOOD, i*.32, -4, .83-.12*i, .181, alt=i)
            t.modes(i*.32, -5, .186, f*.74, [1,1.71,2.5], drop=.32)
    elif k == 'warnswarm':
        for i in range(8):
            t.play(CLOTH, i*.069, -5+i*.67, 1+i*.068, .112, peak=.026, alt=i)
            t.play(FOLIAGE, i*.069, -8+i*.39, 1.16+i*.071, .105, alt=i)
        t.air(.006, -2, .621, 524, 1962, .73, .084)
    elif k in ('warnpack', 'wolfpack', 'hellhounds'):
        t.play(('s0611', 1.33), 0, -1, .81, .944, att=.054)
        if k == 'warnpack':
            t.play(CHAIN, .061, -4, .83, .541)
            horn(t, .035, 195, .7, -9, 1.21)
            t.play(SHEAR, .33, -5, .617, .314, peak=.092)
        else:
            rate = .69 if k == 'wolfpack' else .49
            t.play(('s2953', 7.923), .018, -1, rate, .95, hi=4870, att=.133, rel=.218)
            t.play(('s2953', .128), .107, -2, rate*.89, .69, hi=3640)
            if k == 'hellhounds':
                t.play(FIRE, .023, -4, .56, .897, att=.122)
                drum(t, .281, 128, -1)
        t.play(LEATHER, .474, -4, .84, .282)
    elif k == 'warnstand':
        for i in range(3):
            drum(t, .28*i, 127-i*8)
        t.play(THUNDER, .057, -6, .86, 1.138, att=.264, reverse=True)
        t.play(BRONZE, .561, -3, .46, .753)
        horn(t, .16, 110, 1.047, -9, 1.09)
        horn(t, .39, 165, .901, -10, 1.1)
    elif k == 'rumble':
        t.play(THUNDER, 0, 0, .57, 1.589, reverse=True, hi=1246, att=.424)
        t.air(.044, 0, 1.522, 147, 332, .82)
        t.modes(.352, -3, 1.227, 66, [1,1.02,2.17,3.54], rise=.96)
    elif k == 'champion':
        for i in range(2):
            horn(t, .137*i, 129, .126, -3)
        horn(t, .274, 194, .556, -4, .98)
        t.play(CHAIN, .271, -4, .71, .291)
        t.play(SHEAR, .269, -3, .59, .31)
        drum(t, 0, 152)
        drum(t, .274, 109, -3)
    elif k == 'rally':
        for i in range(2):
            horn(t, .151*i, 185, .139, -2)
            drum(t, .151*i, 142, -3)
        return t.finish(-23.3, .083)
    elif k == 'lordsting':
        horn(t, 0, 147, .262, 0)
        horn(t, .006, 156, .214, -3)
        horn(t, .219, 104, .492, 0)
        t.play(BRONZE, .194, -2, .42, .695)
        t.play(CRACK, .208, -1, .48, .289)
    else:
        raise ValueError(k)
    if k not in ('warnring', 'rumble', 'warnswarm'):
        t.space(.497, -10.4)
    return t.finish(-21.7 if k=='rumble' else -19.8, .119, .593)

def traveller(t, k):
    if k == 'purr':
        t.play(('s0436', .32+1.62*t.n), 0, 0, 1, 1.254, lo=24, hi=4870, att=.062, rel=.181)
        t.play(('s0436', .32+1.62*t.n), .005, -7, 1, 1.25, lo=250, hi=3250, att=.07, rel=.158)
        ring(t, .008, 1318, -15.5, .325)
        ring(t, .127, 1760, -17.3, .263)
        return t.finish(-26.1, .073)
    if k == 'wetstep':
        mud = takes('s0495', .054, .555, 1.297, 2.034, 2.485, 3.287)
        t.play(mud, .003, 0, 1.09, .25, peak=.043, hi=8450)
        t.play(('s1529', .117), .01, -8, .91+.051*t.n, .162, hi=5300)
        t.play(CLOTH, .004, -13, .93, .165, peak=.093)
        t.thump(.007, -5, 151, .102)
        return t.finish(-33.4, .041)
    if k == 'souldepart':
        t.play(CLOTH, .003, -3, .38, .642, reverse=True, peak=.199)
        t.air(.041, -5, .67, 390, 1952, .37, .25)
        t.play(GLINT, .054, -10, .36, .58, reverse=True, att=.212)
        return t.finish(-25.8, .184)
    if k == 'gust':
        t.play(SWIPE, .005, -4, .47, .441, peak=.153)
        t.play(CLOTH, 0, 0, .74, .309, peak=.088)
        t.air(.012, -5, .48, 2476, 259, .35)
        return t.finish(-23.3, .115)
    if k == 'hostile-blade':
        t.play(SWING, .002, 0, .62, .31, peak=.063)
        t.play(CHAIN, .006, -2, .88, .176)
        t.play(SHEAR, .012, -3, .45, .263, peak=.048)
        t.air(.013, -5, .247, 468, 2492, .52, .22)
        return t.finish(-20.4, .113)
    if k == 'shards':
        t.play(BREAK, 0, 0, .79, .258)
        t.play(CRYSTAL, .039, -6, .79, .376)
        return t.finish(-22.8, .104)
    if k in ('heartbeat','heart-answer','bossbeat'):
        second = k == 'heart-answer'
        boss = k == 'bossbeat'
        note = (135 if second else 105) if not boss else 91
        t.play(('s0218', .242 if second else .003), 0, 0, .83 if boss else 1, .196, lo=22, hi=688)
        t.thump(.004, -3, note, .15 if second else .222)
        t.play(THUD, .002, -6, .52 if boss else .79, .142, lo=110, hi=416)
        if boss:
            t.play(LEATHER, .004, -5, .66, .138, hi=1760)
            t.play(PLATE, .01, -8, .48, .214, hi=1346)
        return t.finish(-22.6 if second else -19.8, .05)
    if k in ('sunrise','sunseal','sunseal-two','suncrown','toll'):
        if k == 'toll':
            ring(t, .005, 220, -1, 2.211)
            t.play(BRONZE, .004, -1, .63, 1.587)
            t.play(('Bells59', .004), .02, -6, .52, 1.67)
        elif k == 'sunrise':
            ring(t, 0, 294, 0)
            ring(t, .133, 440, -1)
        elif k == 'suncrown':
            drum(t, 0, 133)
            ring(t, .01, 1175, -4)
            for i, f in enumerate((294,440,587,740,880)):
                ring(t, .046+i*.054, f, -6)
        else:
            ring(t, 0, 880 if k=='sunseal-two' else 587, 0)
        return t.finish(-22.1 if k in ('sunrise','sunseal','sunseal-two') else -20.3, .203)
    if k in ('catch-high', 'catch-low'):
        t.play(LATCH, .001, -1, 1.01, .119, hi=7140)
        t.play(STONE, .003, -6, 1.052, .112, peak=.021)
        ring(t, .015, 523.25 if k=='catch-high' else 392, -3, .194)
        return t.finish(-26.7, .116)
    if k in ('enter','exit','descend'):
        notes = [262,392,523,659,784]
        for i, hz in enumerate(notes if k=='exit' else reversed(notes)):
            ring(t, .116*i, hz, -5, .464)
        if k != 'descend':
            t.play(('s2355', .42), .01, -6, .76, .56, att=.12, hi=1800)
            t.play(CHAIN, .192, -6, .69, .372)
            t.play(FORGE, .565, -1, .38, .312)
            drum(t, .565, 116)
        else:
            t.play(STONE, 0, -6, .56, .433, peak=.121)
        return t.finish(-21.7, .278)
    raise ValueError(k)


def add_calls(add):
    add(BOSSES, 1, herald, 'herald-')
    add('warnswarm warnpack wolfpack hellhounds warnring warnstand rumble lordsting champion rally'.split(), 1, threat)
    add('heartbeat heart-answer bossbeat sunrise sunseal sunseal-two suncrown toll enter exit descend souldepart'.split(),
        1, traveller)
    add('purr catch-high catch-low gust hostile-blade shards'.split(), 2, traveller)
    add(['wetstep'], 6, traveller)
