"""Weapons, human movement and rewards use the same physical set of props."""
from session import Take
from calls import add_calls
from materials import *

PAPER = [('s0164', .074), ('s0362', .067), ('s2212', .027)]
GRASS = takes('s0854', 1.49, 2.98, 10.36, 14.68, 17.525)
PATH = takes('s0514', .377, 1.092, 2.47, 3.158, 5.283)
SNOW = takes('s3363', .286, 4.231, 6.796, 10.541, 13.266)
BAG = takes('s0576', .056, .879, 1.742, 2.49)
ANVIL = takes('s3589', .131, 2.418, 13.505, 15.024)
LID = takes('s0053', .234, .844, 1.303)
CORK = ('s0648', .221)
KEY = ('Glass4', 50.07)


def footsteps(t, key):
    grass = key == 'foot-grass'
    sample = GRASS if grass else SNOW if key == 'step' else PATH
    t.play(sample, .002, 0, 1.09, .208, hi=8200, peak=.029)
    t.play(CLOTH, .01, -12, .93, .183, peak=.092)
    t.play(FOLIAGE if grass else STONE, .013, -8 if grass else -14, 1.1, .151, peak=.034)
    t.thump(.014, -6, 148, .131)
    return t.finish(-35 if grass else -33.5, .033)


def glock(t, at, degree, gain=-3, dur=.271):
    # The glass vase rings at 1527 Hz. Tune this stroke relative to A5.
    speed = (880 / 1527) * 2 ** (degree/12)
    t.play(KEY, at, gain, speed, dur, lo=124, hi=7350, att=.0017)
    t.modes(at+.001, gain-7, dur*.85, 440*2**(degree/12), [1, 2.002, 4.02, 6.06])


def handling(t, k):
    if k in ('ui', 'tally'):
        t.play(('Wood17', 1.327), 0, 0, 1.42 if k == 'ui' else 1.22, .051, hi=5200)
        t.play(GRIP, 0, -9, .92, .054)
        return t.finish(-34, .025)
    if k in ('select', 'back', 'deny'):
        # The confirm latch seats up, cancel drops, an unavailable choice stops dead.
        t.play(GRIP, 0, -3, .81, .085)
        t.play(WOOD, .002, 0, 1.32 if k=='select' else .79, .089, hi=5300)
        if k == 'deny':
            t.play(WOOD, .073, -1, .62, .094, hi=3800, alt=1)
        elif k == 'back':
            t.play(PAPER, .01, -5, 1.61, .11, reverse=True, peak=.046)
            glock(t, .018, -10, -9, .127)
        else:
            glock(t, .031, 4, -7, .163)
            t.play(LATCH, .026, -8, 1.21, .078)
        return t.finish(-29, .029)
    if k in ('gem', 'gemrich', 'pick', 'star-pick'):
        rich = k == 'gemrich'
        t.play(('Bells45', 0), 0, -11, .38, .076, hi=5400)
        glock(t, .001, -5 if k == 'gem' else 2, -2, .123)
        if k != 'gem':
            glock(t, .039, 9 if rich else 7, -4, .234)
        return t.finish(-28 if rich else -32.3, .047)
    if k in ('coin', 'coinland', 'purse', 'sell', 'buy', 'thief'):
        tiny = k in ('coin', 'coinland')
        count = {'thief': 6, 'purse': 5, 'sell': 3, 'buy': 3}.get(k, 1)
        for i in range(count):
            turn = i if k != 'sell' else -i
            t.play(COINS, .052*i, -3, .58+.062*turn, .131, hi=8600, alt=i)
        t.play(('s0339', .043), .004, -7, .57, .156)
        glock(t, .009, 7, -7, .141)
        if not tiny:
            t.play(BAG, 0, -5, 1.19, .161)
            glock(t, .052*(count-1), -3 if k=='sell' else 12, -6, .318)
        return t.finish(-31.9 if tiny else -25, .055)
    if k == 'shopbell':
        t.play(('Bells45', .001), 0, -5, .69, .406)
        t.play(('Bells46', .031), .031, -7, .76, .415)
        t.play(BRONZE, .086, -4, .81, .472)
        return t.finish(-25.5, .143)
    if k in ('wrap', 'tuck', 'flip'):
        t.play(PAPER, 0, 0, 1.58 if k=='flip' else 1.1, .158, peak=.041)
        if k == 'tuck':
            t.play(BAG, .057, -3, 1.39, .142)
        if k == 'wrap':
            t.play(PAPER, .091, -2, .91, .21, alt=1, reverse=True)
            t.play(CORD, .093, -5, 1.11, .128)
        return t.finish(-28.5 if k=='flip' else -26.5, .038)
    if k == 'forge':
        t.play(ANVIL, 0, -2, .78, .421, hi=9900)
        t.play(FORGE, .005, -5, .55, .221)
        t.play(THUD, 0, -3, .73, .14)
        t.thump(.003, -3, 159)
        return t.finish(-21.8, .124)
    if k in ('drinkPotion','gulp','heal'):
        if k == 'drinkPotion':
            t.play(CORK, 0, 0, 1.21, .16)
            t.play(BUBBLE, .082, -5, .82, .217)
        elif k == 'gulp':
            t.play(BUBBLE, 0, 0, .74, .179)
            t.play(BUBBLE, .071, -4, 1.13, .14, alt=1)
        if k != 'gulp':
            glock(t, .012 if k=='heal' else .17, -8, -4)
            glock(t, .097 if k=='heal' else .265, -1, -6, .355)
        return t.finish(-25.8, .11)
    if k in ('chestland','thunk','stamp','chestshake','chestlid','chestopen','chest'):
        land = k in ('chestland', 'thunk', 'stamp')
        t.play(WOOD, 0, 0, .61 if land else .93, .172)
        t.play(CHAIN if k=='chestshake' else LATCH, .014, -6, .57, .132)
        if land:
            t.thump(.002, -2, 146, .177)
        elif k != 'chestshake':
            t.play(('s3205', .151), .045, -9, 1.45, .26)
            t.play(LID, .102, -7, .59, .183)
            t.play(COINS, .152, -6, .87, .22)
            if k != 'chestlid':
                glock(t, .175, -3, -6)
                glock(t, .246, 4, -7, .49)
        return t.finish(-23.5 if k.startswith('chest') and k!='chestshake' else -27, .117)
    if k == 'wood':
        t.play(BRANCH, .01, 0, .77, .196)
        t.play(WOOD, 0, -4, .78, .143)
        t.play(SPLINTER, .031, -6, .67, .214)
        return t.finish(-23, .046)
    raise ValueError(k)


def danger(t, k):
    if k in ('hurt', 'hurt-heavy', 'plate', 'thud', 'bigdie'):
        weight = {'hurt': 1, 'hurt-heavy': .69, 'plate': .98, 'thud': .79, 'bigdie': .57}[k]
        t.play(THUD, .003, 0, weight, .17)
        t.play(LEATHER, .001, -3, weight*.81, .175)
        t.thump(.003, 0, 178*weight, .17/weight)
        if k.startswith('hurt'):
            t.play(CRACK, .01, -6, weight*.77, .151)
            t.play(SLAP, .003, -4, weight*.66, .117)
            t.play(CLOTH, .02, -6, .67, .143, peak=.057)
            t.air(.005, -3, .205, 1563, 215, .09)
            if weight < 1:
                t.play(BAG, .06, -6, .59, .182)
            return t.finish(-17.9, .098)
        if k == 'plate':
            t.play(PLATE, .008, 0, .63, .28)
            t.play(CHAIN, .016, -4, .68, .179)
        if k == 'bigdie':
            t.play(RUBBLE, .009, -6, .49, .282)
            t.play(('Explosions0', .041), .003, -1, .46, .426)
        return t.finish(-21.2 if k=='bigdie' else -23.6, .074)
    if k.startswith('enemy-'):
        # A short rising whistle belongs to threats only. A hero's shots fall.
        t.air(.003, -1, .161, 418, 2460, .51, .21)
        t.modes(.003, -7, .188, 956, [1, 1.99, 2.98], rise=.041, drop=-.713)
        layer = {'enemy-dry': BRANCH, 'enemy-hex': GLINT, 'enemy-fire': FIRE, 'enemy-ice': FROST}
        t.play(layer[k], 0, -4, .98, .145, peak=.027)
        return t.finish(-23.5, .056)
    if k == 'charge':
        t.play(('s0611', 1.776), 0, -3, .67, .321)
        t.play(CLOTH, .006, -2, .7, .291, peak=.078)
        t.air(.003, -2, .324, 127, 1510, .58)
        t.modes(.004, -8, .268, 305, [1, 2.004, 3.02, 4.03], rise=.061, drop=-.87)
        return t.finish(-20.2, .085)
    if k in ('shatter', 'thaw', 'freeze', 'banish'):
        t.play(FROST, .004, -2, .86, .22)
        t.play(BREAK, 0, -4, .65 if k=='shatter' else 1.32, .281)
        t.play(SPLIT, .02, -5, .78, .238)
        if k == 'freeze':
            t.play(CHIME, .03, -6, .54, .308, reverse=True)
        return t.finish(-21.4 if k=='shatter' else -25, .111)
    if k in ('scald','combust','burn'):
        t.play(FIRE, .004, -2, .86, .216)
        t.play(BURN, 0, -3, .94, .24)
        if k == 'scald':
            t.play(('Water19', .124), .001, -3, 1.23, .233)
            t.air(.002, -3, .285, 1560, 3700, .26)
        elif k == 'combust':
            t.thump(.002, -1, 144, .214)
            t.play(('Explosions0', .036), .006, -2, 1.33, .352)
        return t.finish(-27 if k=='burn' else -22.1, .094)
    if k in ('slam','shieldfall','teleport','reap'):
        if k in ('slam','shieldfall'):
            t.play(RUBBLE, .021, -3, .68, .342)
            t.play(THUNDER, .003, -1, .83, .456)
            t.thump(0, -1, 102, .281)
            if k=='shieldfall':
                t.play(PLATE, .001, -4, .61, .392)
        else:
            t.play(SWIPE, 0, -2, .62, .25, peak=.06)
            t.play(CHIME if k=='teleport' else SHEAR, .01, -6, .58, .274, reverse=True, peak=.093)
            t.air(.002, -3, .26, 1932, 216, .37)
        return t.finish(-20 if k=='slam' else -23, .094)
    raise ValueError(k)


MOVES = {
    'whirlwind': (SWING, CLASH, .78), 'arrowstorm': (WHISK, BRANCH, 1.15),
    'cataclysm': (THUNDER, BURN, .68), 'liquidation': (COINS, CHAIN, 1.05),
    'shadowdance': (SHEAR, CLOTH, .96), 'deadrise': (RUBBLE, CRACK, .67),
    'sanctum': (BRONZE, CHIME, .71), 'overgrowth': (BRANCH, FOLIAGE, .59),
    'frenzy': (FORGE, SWIPE, .76), 'purge': (LATCH, GLINT, .93),
}
MARRIAGES = {
    'steamvent': (FROST, FIRE), 'stormglaive': (ARC, ROPE),
    'briarroad': (BRANCH, LATCH), 'maelstrom': (CLOTH, THUNDER),
    'stampede': (CHAIN, BRONZE), 'hallowedaegis': (CLASH, CHIME),
}


def ultimate(t, k):
    a, b, speed = MOVES[k]
    t.play(('Explosions0', .037), .007, -7, .63, .656)
    t.thump(.01, 0, 136, .298)
    t.air(0, -4, .419, 212, 2770, .45)
    t.play(a, 0, -1, speed, .262, peak=.038)
    t.play(b, .037, -4, speed*.94, .46, peak=.117)
    if k in ('arrowstorm', 'shadowdance', 'whirlwind', 'frenzy', 'purge'):
        for i in range(1,4):
            t.play(a, .12*i, -3-i, speed+.055*i, .172, alt=i, peak=.029)
    if k == 'deadrise':
        t.play(('s3463', .005), .15, -7, .59, .481)
    if k == 'cataclysm':
        t.play(ARC, .037, -6, .59, .225)
    if k == 'liquidation':
        t.play(('s2697', 9.59), .04, -5, .61, .437)
    if k == 'sanctum':
        t.play(('Bells59', .004), .069, -5, .594, .823)
    if k == 'overgrowth':
        t.play(STONE, .06, -6, .52, .43)
    t.modes(.104, -10, .682, 161*speed, [1, 2.01, 3.01, 4.011, 6.01], rise=.09)
    return t.finish(-17.4, .29, .64)


def fusion(t, k):
    a, b = MARRIAGES[k]
    t.play(a, 0, -4, .64, .264, peak=.06)
    t.play(b, .027, -3, .87, .204, reverse=True, peak=.05)
    t.air(.008, -6, .173, 380, 1560, .52)
    return t.finish(-27.6, .144)


# A two-note lift is the common language of the inventory. Short rewards keep
# a dry attack. Long rewards add body and a measured gap before the answer.
MOTIFS = {
    'tierup': ([0, 7, 12], -23), 'reveal': ([0], -28), 'revealnew': ([0, 7], -25),
    'find': ([0, 4, 9], -24), 'treasure': ([-5, 0, 7, 12], -22.5),
    'milestone': ([-8, -1, 4, 9], -21), 'lucky': ([2, 7, 11], -24),
    'levelup': ([-8, -3, 4, 2, 9], -20), 'furyready': ([0, 7, 14], -20.6),
    'buffout': ([2, -3, -8], -27), 'shrine': ([2, 9, 14], -23),
    'boon': ([-3, 2, 4, 9], -22), 'relic': ([-8, 0, 7], -23.5),
    'epic': ([-10, -3, 4, 9, 14], -19.8), 'legendary': ([-12, -5, 0, 4, 9, 12], -18.5),
    'evolve': ([-12, -7, 0, 7, 5, 12], -17.7), 'fuse': ([-12, -8, -3, 4, 2, 9, 14], -17.1),
    'record': ([-5, 0, 4, 7, 14], -18.6), 'unlock': ([-5, 0, 7, 9, 12], -19),
    'revive': ([-10, -3, 2, 9], -19), 'leaveTown': ([-8, -1, 4], -24.4),
    'dawn': ([-12, -5, 0, 4, 2, 9, 7, 12], -18),
    'lordslain': ([-10, -3, 2], -21.4), 'champslain': ([-8, -1, 4], -23),
    'bossslain': ([-12, -5, 0, 4, 7, 12], -18.8),
}


def motif(t, key):
    line, level = MOTIFS[key]
    large = level > -20
    gap = .117 if large else .058
    if key in ('dawn','bossslain'):
        gap = .191
    if key in ('leaveTown','tierup','revive','levelup'):
        gap = .092
    if large:
        t.thump(.004, -1, 131, .356)
        t.play(BRONZE, .006, -6, .5, .634)
        t.air(.014, -6, .586, 171, 2784, .49)
    elif key in ('reveal','revealnew','levelup','lucky'):
        t.play(PAPER, 0, -5, 1.41, .113, peak=.029)
    if key == 'leaveTown':
        t.play(('s1787', .25), 0, -4, .73, .348)
    if key == 'furyready':
        t.play(PLATE, .01, -8, .83, .317)
    for i, note in enumerate(line):
        end = i+1 == len(line)
        at = gap*(i + (.45 if end and len(line)>3 else 0))
        length = (.467 if level > -25 else .214) + (.39 if large and end else 0)
        glock(t, at, note, -3 if end else -6, length)
        if level > -25:
            t.modes(at, -6 if end else -8, length*1.1, 220*2**(note/12), [1, 2, 3, 4.015, 5], rise=.011)
        if end and large:
            t.play(GLINT, at, -9, .51, .592, peak=.083)
            t.modes(at, -6, .85, 110*2**(note/12), [1, 1.5, 2.003, 3, 4], rise=.018)
    return t.finish(level, .33 if large else .149, .65)


def scene():
    cues = {}
    def add(keys, count, make, prefix=''):
        for key in keys:
            name = prefix+key
            cues[name] = [None, [make(Take(name, i), key) for i in range(count)]]
    add(['foot-grass','foot-path','step'], 5, footsteps)
    add('ui tally select back deny gem gemrich pick star-pick coin coinland purse sell buy thief shopbell '
        'wrap tuck flip forge drinkPotion gulp heal chestland thunk stamp chestshake chestlid chestopen chest wood'.split(), 3, handling)
    add('hurt hurt-heavy thud bigdie plate enemy-ice enemy-hex enemy-fire enemy-dry charge shatter freeze thaw banish '
        'scald combust burn slam shieldfall teleport reap'.split(), 3, danger)
    add(MOVES, 1, ultimate, 'ult-')
    add(MARRIAGES, 2, fusion, 'fusion-')
    add(MOTIFS, 1, motif)
    add_calls(add)
    return cues
