"""Launches. A dry swing never contains a blow on a target."""
from session import takes
from materials import *


def cut_arc(t, scale=1, edge=-9, tail=.255, heft=-6, pick=0):
    t.play(SWING, .002, 0, scale, tail, lo=88, att=.007, peak=.038, alt=pick)
    t.play(SWIPE, .005, heft, .75*scale, tail, lo=66, att=.008, peak=.043, alt=pick)
    t.play(SHEAR, .012, edge, .67*scale, tail*.78, hi=8200, peak=.025, att=.004, alt=pick)
    t.air(.008, -7, .125/scale, 3250*scale, 510*scale, .26)
    t.air(.001, heft+1, .155/scale, 410*scale, 127*scale, .24)


def blade(t, form, up):
    if form == 'sword':
        # The blade moves through open air. A thin oscillating edge trails
        # the hand. Contact, ring and crunch belong to the collision.
        tempo = (1, .95, 1.06, .975, 1.055)[t.n % 5] * (.82 if up else 1)
        t.play(GRIP, 0, -17, .86*tempo, .07, hi=3900, att=.004, peak=.015)
        t.play(SWING, .002, 0, 1.05*tempo, .247, lo=87, att=.009, peak=.037, bend=.75)
        t.play(SWIPE, .005, -4.5, .76*tempo, .231, lo=62, att=.012, peak=.041, bend=.71)
        t.play(WHISK, .012, -5, .89*tempo, .232, peak=.042, att=.007, bend=.79)
        t.play(SHEAR, .012, -10.6, .78*tempo, .172, lo=1900, hi=7600,
               peak=.029, att=.011, bend=.78)
        t.air(.003, -3, .159, 4485*tempo, 751*tempo, .23, .42)
        t.air(.004, -4, .154, 531*tempo, 131*tempo, .27, .54)
        t.modes(.028, -15.5, .187, 1422, [1, 1.014, 2.61, 3.75, 4.12], rise=.02, drop=.092)
        if up:
            t.play(CHIME, .026, -12, .81, .34, reverse=True, peak=.12, att=.033)
            t.air(.048, -6, .22, 200, 1540, .28)
    elif form == 'chop':
        t.play(GRIP, 0, -6, .71, .12)
        cut_arc(t, .75, -16, .21, -1)
        t.play(CLOTH, .01, -8, .84, .19, peak=.065)
        if up:
            t.play(SWING, .067, -4, 1.16, .14, peak=.024, alt=1)
    elif form == 'throw':
        # The handle passes once, then the head moves through the air in widening arcs.
        t.play(GRIP, 0, -7, .79, .089)
        t.play(CLOTH, 0, -5, .76, .2, peak=.033)
        for i, dt in enumerate([0, .092, .202, .337] if up else [0, .106, .25]):
            t.play(SWIPE, dt, -i*(2 if up else 3.8), .89-.092*i, .157, peak=.036, alt=i)
            t.air(dt, -2-2.8*i, .137, 690-i*97, 135, .37)
            t.play(SHEAR, dt+.014, -12-2*i, .61-i*.058, .118, hi=6800, peak=.023)
    elif form == 'scythe':
        cut_arc(t, .56, -6, .354, -4)
        t.play(WHISK, .043, -4, .57, .41, peak=.096)
        t.play(('Metal60', .01), .105, -15, .41, .32, hi=6100, att=.012)
        if up:
            t.play(CUTTING, .127, -9, .78, .192)
    elif form == 'orbit':
        for i in range(4):
            t.play(WHISK, .09*i, -2*i, 1.18-.11*i, .135, peak=.029, alt=i)
            t.play(SHEAR, .09*i+.017, -9-2*i, .89, .123, peak=.029, alt=i)
        if up:
            t.play(PLATE, .01, -8, .98, .36)
    elif form == 'knife':
        t.play(WHISK, 0, 0, 1.51, .145, peak=.026)
        t.play(SHEAR, .008, -7, 1.12, .096, peak=.016)
        t.air(.007, -7, .1, 4900, 1560, .2)
        if up:
            t.play(SWIPE, .036, -6, 1.17, .13, peak=.034)
    elif form == 'whip':
        t.play(ROPE, 0, -4, 1.2, .14, peak=.036)
        t.play([('s2949', .205), ('s2950', .2), ('s2961', .49)], .032, 0, .81, .227, hi=10700, peak=.016)
        t.thump(.043, -4, 181, .128)
        if up:
            t.play(CHAIN, .064, -8, .89, .19)
    elif form == 'echo':
        t.play(SHEAR, 0, -3, .92, .137, reverse=True, peak=.033)
        t.play(SWING, .007, 0, 1.34, .12, peak=.015)
        t.play(SWING, .087, -6 if up else -10, .72, .19, peak=.044, reverse=True, alt=1)
        if up:
            t.play(CRYSTAL, .082, -10, .52, .23)
    elif form == 'greatsword':
        cut_arc(t, .65, -7, .29, -1)
        t.play(CHAIN, .011, -9, .54, .146)
        t.air(.01, 0, .26, 322, 85, .27)
        if up:
            t.play(RUBBLE, .075, -4, .72, .25)
    elif form in ('guard', 'shield', 'charge'):
        k = {'charge': .84, 'guard': 1.06, 'shield': .74}[form]
        cut_arc(t, k, -11, .206, -5)
        if form == 'charge':
            t.play(('s0611', .304), 0, -3, .75, .21)
            t.play(GRIP, .041, -5, .92, .109)
        else:
            t.play(PLATE, .013, -5 if form == 'shield' else -9, k, .186)
            t.play(LEATHER, 0, -7, k, .135)
        if up:
            t.play(CHAIN, .05, -8, .82, .18)
            t.air(.034, -5, .228, 172, 750, .14)
    elif form in ('votive', 'wing'):
        votive = form == 'votive'
        cut_arc(t, .87 if votive else 1.23, -10, .225, -6)
        t.play(BRONZE if votive else CHIME, .03, -8, .52 if votive else .89, .32)
        if not votive:
            t.play(CLOTH, .049, -6, 1.31, .178, reverse=True, peak=.035)
        if up:
            t.play(CRYSTAL, .073, -10, .858 if votive else 1.153, .335)
    else:
        return False
    return True


def bow(t, form, up):
    bolt = form in ('crossbow', 'ratchet')
    d = dict(bow=1, crossbow=.79, ratchet=.68, split=1.13, wire=1.23)[form]
    k = (1, .96, 1.04, .98, 1.018)[t.n % 5] * d
    t.play(('s0549', .107), 0, 0 if bolt else -3, k, .208, hi=12800)
    t.play(WOOD, .003, -6 if bolt else -15, k*1.3, .1, alt=1)
    t.play(WHISK, .009, -5, 1.09*k, .22, peak=.056)
    t.air(.007, -5, .201, 3670*k, 925, .29)
    # A short release, the bending limb and vibrating string all die in the hand.
    t.modes(.005, -7 if bolt else -1, .152 if bolt else .299, 207*k,
            [1, 2.013, 3.03, 4.07, 6.12, 9.16, 11.23, 16.37], drop=.39)
    if not bolt:
        # The nock slips off the string, the limbs rebound and brace.
        t.play(CORD, .011, -7, .69*k, .133, peak=.034)
        t.modes(.014, -4, .219, 417*k, [1, 1.952, 2.993, 4.05, 5.153, 7.019], drop=.46, rise=.005)
        t.play(WHISK, .043, -6, 1.17*k, .175, peak=.059, alt=2)
        t.air(.028, -8, .162, 4210, 1530, .39, .09)
    if bolt:
        t.play(LATCH, .001, -1, .84 if form == 'crossbow' else .68, .132, hi=9050)
        t.thump(.004, -4, 208, .102)
        if form == 'ratchet':
            for i in range(3):
                t.play(GRIP, .052+i*.036, -6-i, .94+i*.09, .043, alt=i)
        if up:
            t.play(('Metal60', .009), .04, -9, .65, .115)
            t.play(CHAIN, .061, -7, 1.1, .12)
    elif form == 'wire':
        t.modes(.018, -6, .237, 484, [1, 1.007, 2.03, 4.11, 6.2], drop=.13)
        t.play(CHIME, .054, -10, .72, .183, reverse=True)
    elif form == 'split':
        t.play(BRANCH, .031, -7, 1.45, .087)
        t.play(WHISK, .047, -4, .95, .111, peak=.024, alt=1)
    else:
        t.play(CORD, 0, -12, 1.32, .078)
    if up and not bolt:
        t.play(FROST, .023, -11, 1.26, .109)
        t.play(SWIPE, .034, -6, 1.21, .134, peak=.021)


def disc(t, form, up, phase):
    copper = form == 'return'
    edge = COINS if copper else SHEAR
    if phase == 'catch':
        t.play(LEATHER, 0, -3, 1.2, .096)
        t.play(LATCH if not copper else COINS, .008, -7, .68, .091)
        t.thump(.002, -2, 198, .099)
        return
    back = phase == 'return'
    for i, dt in enumerate([0, .13, .246, .343, .423] if back else [0, .071, .164, .276, .4, .54]):
        far = 4-i if back else i
        t.play(ROPE, dt, -2.35*far, 1.29-.105*far, .149, peak=.052, alt=i)
        t.play(edge, dt+.005, -9-2.3*far, (.71 if up else .59)-.048*far, .127, peak=.023, alt=i)
        t.air(dt+.009, -1-2.65*far, .135, 1031-112*far, 236, .34)
    if up:
        t.play(CHIME, .117 if back else .012, -14, .74 if copper else .49, .425, reverse=back)
    t.air(.01, -8, .554 if back else .63, 425 if back else 1330, 1330 if back else 425, .85 if back else .16, .109)



def wild(t, form, up):
    if form == 'spikes':
        for i in range(5 if up else 3):
            t.play(LATCH, i*.027, -3-i, .94+.11*i, .134, alt=i)
            t.play(STONE, i*.029, -6-i, .78+.056*i, .092, alt=i)
        t.play(SWIPE, 0, -4, 1.27, .142, peak=.023)
    elif form == 'hook':
        t.play(CHAIN, 0, -1, .53, .28)
        t.play(SWIPE, .005, 0, .66, .262, peak=.046)
        t.play(LATCH, .13, -5, .47, .124)
        if up:
            t.play(SPLAT, .022, -6, .78, .192)
            t.play(CHAIN, .123, -5, .74, .174, alt=1)
    elif form == 'drain':
        t.play(SPLAT, 0, -3, .65, .25, reverse=True, peak=.061)
        t.play(CUTTING, .017, -4, .87, .21)
        t.air(.012, -5, .207, 204, 1392, .75, .24)
        if up:
            t.play(CORD, .063, -5, .69, .178)
    elif form in ('thorn', 'root', 'briar'):
        d = {'thorn': 1.12, 'root': .56, 'briar': .83}[form]
        t.play(BRANCH, .01, 0, d, .23)
        t.play(FOLIAGE, 0, -4, d*.93, .26)
        t.play(SPLINTER, .046, -6, d, .163, alt=1)
        if form == 'root':
            t.play(RUBBLE, .012, -2, .55, .28)
            t.thump(.012, -1, 120, .25)
        if form == 'briar':
            t.play(WHISK, .005, -3, .9, .18, peak=.04)
        if up:
            t.play(BRANCH, .08, -6, d*.73, .24, alt=2)
            t.play(SPLIT, .017, -7, .62, .2)
    elif form == 'bones':
        t.play(('Wood8', .044), .023, -3, .62, .312)
        for i in range(4 if up else 2):
            t.play(CRACK, i*.043, -i, .53+i*.124, .102, alt=i)
        t.air(.01, -8, .26, 810, 211)
    elif form == 'crow':
        t.play(CLOTH, 0, -2, .92, .209, peak=.028)
        t.play(takes('s3463', 0, .666, 1.37), .009, -8, .69, .26, hi=4900)
        t.play(CRACK, .055, -6, .96, .184)
        if up:
            t.play(CLOTH, .126, -3, .92, .13, peak=.05, reverse=True)
    else:
        return False
    return True


def elements(t, form, up):
    if form == 'flame':
        t.play(('Fire6', 1.014), 0, -2, .89, .26, att=.007)
        t.play(('Fire4', .003), .003, -9, .72, .146)
        t.play(BURN, .024, -2, .7, .397)
        t.play(FIRE, .102, -7, .85, .281)
        t.air(0, -1, .29, 264, 1770, .22)
        t.play(SWIPE, .002, -2, .59, .25, peak=.043)
        t.thump(.012, -4, 157, .139)
        if up:
            t.play(RUBBLE, .023, -4, .52, .31)
    elif form == 'glass':
        t.play(BREAK, 0, -2, .87, .371, hi=9500)
        t.play(SPLAT, .004, -4, .9, .22)
        t.play(FIRE, .054, -6, .99, .33)
        t.air(.023, 0, .28, 288, 1397)
        t.thump(.011, -2, 162, .154)
        if up:
            t.play(BURN, .087, -3, .6, .286)
    elif form in ('storm', 'chain'):
        # The roll belongs to the impact. Repeated arcs leave room for that low tail.
        t.play(ARC, 0, -2, .67 if form == 'storm' else 1.2, .143, hi=9200)
        t.play(SPARK, .009, -2, .74, .164, alt=1)
        t.air(.008, -3, .152, 1650, 308, .07, .19)
        if form == 'storm':
            t.play(BRANCH, 0, -3, .73, .167)
        else:
            t.play(THUNDER, .015, -6, 1.16, .228, hi=3300)
            for i, dt in enumerate((.018, .059, .1, .173, .212)[:5 if up else 4]):
                t.play(ARC, dt, -1-1.33*i, .67+i*.204, .055, alt=i)
                t.air(dt, -3-1.5*i, .057, 2100+415*i, 406, .12, .13)
            t.modes(.026, -8, .24, 94, [1, 1.014, 2.99, 5.01, 7.1, 14.2, 22.1], drop=.27)
        if up:
            t.air(0, -6, .212, 2760, 290, .14)
    elif form == 'ice':
        t.play(SPLIT, 0, 0, .9, .219)
        t.play(FROST, .006, -2, .76, .251)
        t.play(CRYSTAL, .036, -10, 1.34, .286)
        t.air(.004, -4, .23, 462, 3635, .27)
        if up:
            t.play(BREAK, .023, -6, 1.25, .266, hi=9650)
            t.play(SPLIT, .083, -8, .5, .192, alt=2)
    elif form in ('puff', 'mist'):
        t.play(BUBBLE, 0, -5, .8 if form == 'mist' else 1.21, .19)
        t.play(('Water19', .04), .015, -3, .71, .21, peak=.048)
        t.air(.002, 0, .26, 1235 if form == 'mist' else 630, 248, .1)
        if form == 'puff':
            t.play(FOLIAGE, .002, -3, 1.27, .154)
        if up:
            t.play(SPLAT, .032, -5, .74, .23, reverse=True)
    else:
        return False
    return True


def spell(t, form, up):
    if form in ('rune', 'pendulum'):
        stone = form == 'rune'
        t.play(STONE if stone else LATCH, 0, -2, .78, .156)
        t.play(CRYSTAL, .004, -5, .58 if stone else .87, .292)
        t.air(.001, -3, .19, 299, 2204)
        if not stone:
            t.play(SMALL, .086, -7, .64, .212)
        if up:
            t.play(GLINT, .044, -8, .9, .293, reverse=True)
    elif form == 'ray':
        t.play(CHIME, 0, -6, .94, .173, reverse=True, peak=.034)
        t.play(ARC, .013, -5, 1.28, .105)
        t.air(.004, 0, .176, 3800, 371, .08, .31)
        t.modes(.024, -12, .17, 580, [1, 1.51, 2.005, 3.01], drop=1.42)
        if up:
            t.play(BREAK, .048, -8, 1.5, .167)
    elif form == 'pillar':
        t.play(BRONZE, .005, -6, .63, .331)
        t.play(SWIPE, .001, -3, .81, .212, peak=.03)
        t.play(THUD, .02, -1, .7, .19)
        t.thump(.013, -1, 151, .224)
        if up:
            t.play(CLASH, .042, -9, .45, .186)
    elif form in ('aura', 'wisp', 'lantern', 'star'):
        k = {'aura': .41, 'wisp': 1.16, 'lantern': .65, 'star': .86}[form]
        t.play(CRYSTAL, .005, -6, k, .204)
        t.play(GLINT, .012, -8, .61, .258, reverse=form=='wisp', peak=.055)
        t.air(0, 0, .157, 441, 1964*k, .22)
        if form == 'star':
            t.play(SWIPE, .003, -3, 1.1, .143, peak=.026)
        if form == 'lantern':
            t.play(FIRE, .004, -3, 1.17, .157)
        if form == 'aura':
            t.play(BRONZE, .01, -7, .73, .213)
        if up:
            t.play(CHIME, .043, -10, k*1.5, .209)
    elif form == 'bell':
        t.play(('Bells59', .004), .004, -4, .63 if up else .87, .93)
        t.play(BRONZE, .007, -9, .47, .761)
        t.modes(.006, -4, .984, 150 if up else 206, [1, 2.006, 2.406, 3.011, 4.07, 6.312])
        t.thump(.002, -6, 166, .176)
    elif form == 'horn':
        t.play(BRONZE, 0, -10, .45, .433, reverse=True, peak=.132)
        t.play(CLOTH, 0, -3, .48, .392, peak=.138)
        t.modes(.018, -6, .506, 164 if up else 218, [1, 1.009, 2, 3, 4.016, 5, 6], rise=.077, drop=-.149)
        t.air(0, 0, .54, 285, 2590, .35)
    elif form == 'vortex':
        t.play(('Explosions0', .03), 0, -5, .75, .574, reverse=True, peak=.399)
        t.play(RUBBLE, .113, -6, .6, .378, reverse=True)
        t.air(0, 0, .573, 1060, 175, .71, .23)
        if up:
            t.play(THUNDER, .13, -3, .65, .431)
    elif form == 'hourglass':
        for i in range(3):
            t.play(GRIP, .112*i, -3-i, .87+.15*i, .066, alt=i)
            t.play(CRYSTAL, .112*i, -7-i, .79-.11*i, .141, alt=i)
        t.play(STONE, .013, -6, .86, .422, reverse=True, peak=.204)
        t.air(0, -5, .37, 1433, 267, .49)
        if up:
            t.play(BRONZE, .237, -7, .41, .339)
    else:
        raise ValueError(form)


def penny(t, form, up):
    t.play(COINS, .006, -5, .68, .148, hi=8900)
    t.play(('s2697', 7.663), 0, -6, .67, .165, peak=.033)
    t.play(WHISK, 0, -2, 1.37, .135, peak=.038)
    if form == 'furnace':
        t.play(FIRE, 0, -4, 1, .183)
        t.thump(.007, -4, 160, .134)
    elif form == 'crown':
        t.play(SMALL, .023, -8, .84, .173)
    elif form == 'arc':
        t.play(SPARK, .007, -3, 1.32, .149)
    elif form == 'foundry':
        t.play(FORGE, .013, -7, .45, .173)
        t.thump(.013, -6, 137)
    elif form == 'hail':
        t.play(LATCH, .037, -5, 1.18, .093)
    elif up:
        t.play(('s0339', .043), .023, -6, .62, .197)


def release(t, family, evolved, phase='out'):
    up = evolved
    if family in ('glaive', 'return'):
        disc(t, family, up, phase)
    elif family in ('bow', 'crossbow', 'split', 'ratchet', 'wire'):
        bow(t, family, up)
    elif family in ('coin', 'penny', 'furnace', 'crown', 'arc', 'foundry', 'hail'):
        penny(t, family, up)
    elif not (blade(t, family, up) or wild(t, family, up) or elements(t, family, up)):
        spell(t, family, up)
    contact = family in ('mist', 'aura', 'lantern', 'star', 'crown', 'furnace')
    light = family in ('coin', 'penny', 'knife', 'wisp', 'hail', 'spikes', 'crow')
    level = -22.3 if family == 'sword' else -25 if contact else -22 if light else -20.2
    tail = .028 if phase == 'catch' else .19 if family in ('pillar', 'vortex', 'bell', 'horn') else .078
    return t.finish(level + (.55 if up else 0), tail)
