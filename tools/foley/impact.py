"""Dry contacts, with a second layer selected by what the attack actually struck."""
from materials import *


def strike(t, attack):
    if attack == 'cut':
        # The edge makes a short nick on contact. Leave the low note and
        # the longer resonance to what the player actually struck.
        t.play(SHEAR, .005, -1.5, .54, .138, peak=.015, lo=1310, hi=9800)
        t.play(SLAP, .001, -1.5, .73, .087, peak=.005)
        t.play(CLASH, .012, -5.7, .74, .235, lo=1030, hi=8070, peak=.016, att=.004)
        t.modes(.009, -6.3, .192, 1293, [1, 1.02, 2.97, 3.65], drop=.018, rise=.002)
        t.thump(.004, 0, 241, .088)
    elif attack == 'chop':
        t.play(FORGE, .002, -6, .39, .16, hi=5800)
        t.play(CRACK, .003, -3, .67, .151)
        t.play(WOOD, 0, -3, .67, .16)
        t.thump(.004, -1, 133, .143)
    elif attack == 'shaft':
        t.play(PIERCE, 0, 0, .92, .189)
        t.play(BRANCH, .009, -10, 1.33, .093)
        t.modes(.01, -5, .18, 301, [1, 2.71, 5.37, 8.5], drop=.18)
        t.thump(.008, -3, 167, .127)
    elif attack == 'pierce':
        t.play(PIERCE, .001, -1, 1.32, .109)
        t.play(CRACK, .004, -6, 1.19, .092)
        t.play(SLAP, .001, -5, .93, .12)
    elif attack == 'crush':
        t.play(('s1588', .024), 0, -6, .44, .156)
        t.play(THUD, 0, -2, .8, .144)
        t.thump(.003, 0, 142, .143)
    elif attack == 'flame':
        t.play(BURN, 0, -1, 1.3, .155)
        t.air(.001, 0, .125, 613, 125)
    elif attack == 'ice':
        t.play(FROST, .004, 0, 1.18, .157)
        t.play(SPLIT, .001, -3, .56, .17)
    elif attack == 'spark':
        t.play(ARC, 0, 0, .8, .074)
        t.play(CRACK, .004, -3, 1.06, .081)
        t.thump(.002, -1, 186, .094)
    elif attack == 'spirit':
        t.play(GLINT, 0, -4, .45, .159, peak=.015)
        t.play(THUD, 0, -1, 1.21, .134)
        t.air(.001, -4, .09, 1560, 285, .11)
    elif attack == 'tangle':
        t.play(BRANCH, 0, 0, .78, .144)
        t.play(FOLIAGE, .012, -5, .89, .176)
        t.thump(.003, -1, 140)
    elif attack == 'coin':
        t.play(PIERCE, .001, 0, 1.4, .121)
        t.play(COINS, .008, -3, .56, .123, hi=8200)
    elif attack == 'venom':
        t.play(SPLAT, 0, 0, .98, .13)
        t.play(BUBBLE, .008, -6, 1.1, .128)
    elif attack == 'critical':
        t.play(CLASH, .005, -6, .57, .197, hi=6900)
        t.play(CRACK, .002, -4, 1.21, .104)
        t.play(THUD, 0, -4, .76, .13)
        t.thump(.002, -1, 161, .14)
    else:
        raise ValueError(attack)
    return t.finish(-22.8 if attack == 'critical' else -23.7 if attack == 'cut' else -24.8, .039)


def surface(t, kind):
    if kind == 'flesh':
        t.play(THUD, 0, -1, .78, .137, peak=.006)
        t.play(CUTTING, .005, -3, .91, .158, peak=.013)
        t.play(SPLAT, .018, -6, .77, .135, peak=.018)
        t.thump(.002, -2, 138, .137)
    elif kind == 'bone':
        # A hard first crack, then two smaller pieces rattling away.
        t.play(CRACK, 0, -1, .78, .137, peak=.009)
        t.play(WOOD, .003, -2, 1.37, .112, peak=.009)
        t.modes(.003, -3, .091, 691, [1,1.722,2.52,4.81], drop=.016)
        t.play(BRANCH, .054, -3, 1.08, .097, peak=.007, alt=1)
        t.play(WOOD, .116, -10, 1.53, .096, peak=.006, alt=2)
    elif kind == 'stone':
        t.play(('s0005', 3.37), 0, 0, .59, .119, peak=.01)
        t.play(STONE, .013, -2, .85, .19, peak=.025)
        t.play(RUBBLE, .034, -5, .96, .258, peak=.023)
        t.thump(.003, -4, 154, .145)
    elif kind == 'shield':
        t.play(PLATE, .001, -1, .64, .354, peak=.008)
        t.play(CLASH, .008, -6, .58, .291, peak=.011)
        t.play(CHAIN, .061, -7, .53, .187, peak=.02)
        t.thump(.004, -1, 168, .18)
        t.modes(.003, -3, .387, 345, [1, 1.779, 2.671, 4.115, 6.622], drop=.022)
    elif kind == 'plate':
        t.play(CLASH, 0, -1, .91, .316, hi=9300, peak=.009)
        t.play(PLATE, .006, -2, 1.12, .231, peak=.012)
        t.play(CHAIN, .06, -6, .97, .175, peak=.029)
        t.modes(.002, -4, .267, 1218, [1, 1.013, 2.15, 2.891, 4.19])
    elif kind == 'slime':
        t.play(SPLAT, 0, -1, .84, .194, peak=.014)
        t.play(BUBBLE, .018, 0, 1.15, .252, peak=.07, bend=.54)
        t.play(BUBBLE, .083, -8, 1.92, .181, peak=.071, alt=1, bend=1.44)
    elif kind == 'shell':
        t.play(SPLIT, 0, 0, .77, .219, peak=.021)
        t.play(CRYSTAL, .013, -6, .81, .177, peak=.018)
        t.play(FROST, .037, -4, 1.36, .213, peak=.081)
        t.play(CRYSTAL, .092, -9, 1.26, .176, peak=.021, alt=2)
    elif kind == 'bark':
        t.play(WOOD, 0, 0, .75, .225, peak=.006)
        t.play(BRANCH, .008, -5, .76, .129, peak=.007)
        t.modes(.004, -3, .13, 253, [1,2.95,4.02,7.27], drop=.055)
        t.play(BRANCH, .078, -8, 1.35, .117, peak=.012, alt=2)
    elif kind == 'ghost':
        t.play(CLOTH, 0, -1, .67, .27, reverse=True, peak=.065)
        t.air(.006, 0, .246, 357, 2700, .29, .175)
        t.play(CHIME, .025, -8, .36, .337, reverse=True, peak=.118, att=.054)
    else:
        raise ValueError(kind)
    return t.finish(-20.9 if kind == 'shield' else -22.4 if kind == 'plate' else -21.7, .055)


def blast(t, kind):
    t.play(('Explosions0', .037), 0, -2, [.93, .81, 1.04, .99][t.n%4], .47)
    t.thump(.008, -1, 106, .246)
    t.air(0, -3, .305, 976, 129, .064)
    if kind == 'storm':
        t.play(THUNDER, 0, 0, .88, .81)
        t.play(BRANCH, .002, -4, .53, .164)
    elif kind == 'fire':
        t.play(BURN, .005, -3, .78, .486)
        t.play(FIRE, .12, -6, 1.1, .39)
    elif kind == 'iron':
        t.play(PLATE, .015, -6, .73, .26)
        t.play(FORGE, 0, -4, .59, .23)
    elif kind == 'void':
        t.play(RUBBLE, .001, -1, .45, .387)
        t.air(.074, -6, .421, 948, 197, .59, .15)
    else:
        t.play(STONE, .018, -6, .58, .36)
    return t.finish(-21.3, .15)


def fallen(t, kind):
    if kind == 'blood':
        t.play(THUD, 0, -1, .66, .119)
        t.play(CUTTING, .006, -2, .63, .166)
        t.play(SPLAT, .024, -9, .92, .131)
    elif kind == 'bones':
        t.play(('Wood8', .052), 0, -3, 1.27, .218)
        t.play(CRACK, .012, -2, .54, .12)
        t.play(WOOD, .046, -4, 1.5, .104)
    elif kind == 'goo':
        t.play(SPLAT, .002, 0, .74, .203)
        t.play(BUBBLE, .022, -5, .74, .16)
    elif kind in ('ecto', 'dark'):
        t.play(CLOTH, .003, 0, .87, .202, reverse=True, peak=.041)
        t.air(0, -3, .229, 1214 if kind=='ecto' else 687, 195, .091)
        if kind == 'ecto':
            t.play(GLINT, .01, -8, .47, .209)
    elif kind == 'ash':
        t.play(BURN, 0, 0, .79, .228)
        t.air(0, -2, .174, 699, 193, .08)
    elif kind == 'sand':
        t.play(STONE, 0, -3, 1.2, .188)
        t.play(RUBBLE, .004, -2, .91, .21)
    elif kind == 'ice':
        t.play(SPLIT, 0, -3, 1.08, .206)
        t.play(BREAK, 0, -4, .82, .204)
    elif kind == 'sap':
        t.play(SPLINTER, .003, -1, .83, .163)
        t.play(FOLIAGE, .005, -2, 1.23, .171)
    elif kind == 'gold':
        t.play(COINS, 0, 0, .78, .21)
        t.play(THUD, .004, -1, .94, .104)
    else:
        raise ValueError(kind)
    return t.finish(-28, .044)
