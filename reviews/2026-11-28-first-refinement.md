# First refinement hero art

## November 30 human review

Start with **First refinement** in Field Studio. Garran now cuts downward across his shield. Watch his blade clear the rim, then switch to Walking strike to see the same cut over alternating feet. Seraphine's tabard overlaps her hips, Cassian keeps his supporting greave visible beneath the scutum, and Leopold carries the same breastplate through guard and contact. The rim of Leopold's shield leaves his arm with the shield during his fall.

Ylva cuts first with the lead axe, then brings the second past her pelt. Aurelia's near wing has a darker underside against the snow and folds against her back during the fall. Maera keeps her eyes visible beneath the sallet and her sword low as she leads with her shield. Kael's jade eye stays in the hood shadow. Vesper has a visible cheek and nose, and Sylva's warm braid separates her face from the green hood.

Ea-nāṣir casts a short loop of leather from the wrist while carrying the copper. The game's hit distance and damage follow the same rules as before. Rowan's willow leaves follow the lantern through recovery. Sylva’s bow and Rowan’s staff touch at one end and roll onto the ground.

The full-roster fall review found five other weapons that remained upright after their owners faded. Eldrin's and Solas's staffs now fall to the left, while Bramwyn's and Nerezza's settle to the right in their native facing. Bran's crossbow tips from its front limb onto its stock. Reviewers checked the initial contact, the roll to rest, the departing soul and the return to guard in both directions. Edric deliberately plants his sword before he kneels in prayer.

*Recording not kept in the public repo: 2026-11-30-first-refinement-review.gif, Twelve revised heroes in idle, walk, strike, walking strike and fall on Frostfell. It stays on this PC in the local ref refs/archive/codex/playability-and-progression.*

## November 28 review

The working base was the **First refinement** card for each of the 23 Field Studio heroes. The two paint catalogs, their renderer and the variant registration module matched the files served by the linked studio when work began. The main image is the first standing frame on that card.

The first reviewer examined the main image and each motion track, then returned after the first artist pass. A second reviewer began with the revised artwork and reviewed it again after the next corrections. The checks covered both facings, loop boundaries, stationary strikes, strikes at every gait phase, the collapse, discarded equipment and the departing soul.

![All 23 First refinement main images, before on the left and polished on the right](media/2026-11-28-first-refinement.png)

| Hero | Details to look for |
| --- | --- |
| Knight | The visor slit, gauntlet and shield separate at rest. The near shield turns edge-on during the stride. |
| Ranger | Horn nocks remain visible either side of the grip. The hood frames the face and the bow keeps its material finish after landing. |
| Sorcerer | A cool collar shadow separates the beard from the ivory mantle. The indigo hem and cuff follow the cast. |
| Shadow | The eyes sit inside the hood opening. The lead knife thrusts and the second cuts forward and down beneath it. Teal folds trail behind the floating body. |
| Necromancer | The book has a shaded end and a short page highlight alongside the fingers. The plum wool turns with the body. |
| Paladin | A stepped highlight follows the far shoulder of the brass shield. The shield and gauntlet stay distinct as the blade comes forward. |
| Druid | A warm cheek and temple sit above a light beard. The sewn green hood and its trailing edge retain their shape in motion. |
| Berserker | The two axe heads follow separate paths through the playable strike. The warm hair and cool fur shoulder remain distinct behind the grips. Both discarded axe heads keep their steel finish. |
| Witch Hunter | A leather cuff separates the wrist from the crossbow stock. The brim casts a short shadow beside the nose. |
| Footman | The ash boards turn around a metal boss. The thrust shares the travelling pelvis and keeps the shield attached at full reach. |
| Marksman | The dark underside of the brim separates copper hair from the blue shoulder. The fallen stock and bow limb retain distinct materials. |
| Templar | A single folded facing marks the linen surcoat. Its broad surface follows the breath without a second panel flashing over it. |
| Trailblazer | A rolled hood edge frames the face. The stationary draw keeps its ground contact. |
| Thornkeeper | A beard shadow separates the face and shoulder. The staff rises from an upright grip through anticipation. |
| Wraith | A shaded inner cowl frames the eyes. The offhand knife follows the lead with a lower cut, then folds inward. The glide and slash share a hovering height. |
| Gravebinder | Pale knuckles separate from the skull staff and plum cuff. The front tabard follows the robe during travel. |
| Arcanist | A short brim highlight leaves the eye in shadow. The two warm flames remain distinct from the indigo clothing. |
| Praetorian | A domed boss and shaded flank give the scutum depth. The cool plate and its bronze edge turn together. |
| Seraph | A cool cutting edge stays distinct where the sword crosses the warm shield and mantle. |
| Boltguard | The cheek sits below the felt brim. A cool lower crossbow tip and a dark cuff separate the limb from the warm stock. |
| Swordbearer | The raised breastplate ridge, shield and blade read as separate steel planes. The blue-steel material continues through the release. |
| Sentinel | A transverse brace and shaded inner edge give the olive shield depth. The shield arm extends after the sword clears it, then folds back to guard. |
| Copper Merchant | The free hand cradles the copper while the whip hand cracks the lash. The carved beard and woven hem move with their respective pieces as the statue topples. |

The paired attacks were checked in the playable crypt strike window, including movement and the handoff to guard. Berserker, Shadow and Wraith use two blades or axes. Ea-nāṣir cracks the whip on manual input. His copper projectile fires independently. Sentinel's Watchblade also uses her shield offensively. Her existing successful-hit counter still determines when the bash deals damage.

The November 28 Frostfell packet contains 13,910 pose and facing samples, including 6,720 travelling strikes. At that stage every main image retained its original silhouette when aligned on its own bounds. All 23 death sequences began on the painted standing pose when aligned to the world anchor. The five heroes with paired attacks also received a separate check against the normal crypt strike clock.

## Strike onset, recovery and loop review

The First refinement card plays the same opening cut, shot or cast as a manual crypt strike. The weapon moves straight into the action on the first tick. Each hero then recovers to the ordinary standing guard or the carry for the foot currently supporting the body. Clicking the selected motion again replays it from the start. Switching between Walk and Walking strike keeps the current step.

*Recording not kept in the public repo: 2026-11-28-first-refinement-strikes.gif, Knight, Paladin and Berserker striking and recovering on Frostfell. It stays on this PC in the local ref refs/archive/codex/playability-and-progression.*

Knight keeps his shield steady while his greaves exchange support. His planted heel moved less than one world pixel over each of seven measured support intervals. Shadow's glide has a slower cadence, and Berserker's axes and the Copper Merchant's coil move with the hands as their faces stay steady through idle. The wrists of the bow archers come off the string, the heavy swords clear their shields, and the Merchant finishes drawing back his whip as the lash fades. Paladin's slim gold-tipped blade and Necromancer's bound book keep their standing artwork as the hands release them during death.

The worker and reviewer checked every hero through the last frame and back to the start. A second reviewer checked the integrated build independently. The ending poses match all 23 native standing guards and all 360 walking or gliding phases. The recordings show both facings, with each fall allowed to run through the soul's departure, the landed equipment and the next hit. Select a motion in the [Field Studio](https://gamevibe.si/field-studio/?hero=berserker&map=frozen&set=refined&look=refined&motion=strike).

## November 29 artwork and strike timing

Aurelia keeps her original 31-pixel standing height. Her two ivory wings open from the shoulders, the far pinion clears her face at contact, and her blue shield stays visible against the feathers. Seraphine brings her gold-tipped sword over the shield and cuts down past the knee. The recording below shows Cassian's earlier forward thrust.

*Recording not kept in the public repo: 2026-11-29-three-heroes.gif, Aurelia, Paladin and Praetorian on Frostfell, with their previous strikes above the revised strikes. It stays on this PC in the local ref refs/archive/codex/playability-and-progression.*

Across the 23 heroes, the time from the first visible action to the ordinary guard previously ranged from 208 to 417 milliseconds. Each First refinement now reaches the standing guard or the current walking carry at 250 milliseconds. The next dashboard strike starts at 500 milliseconds. Both directions and both kinds of strike were sampled at 60 and 120 Hz. Knight and Sentinel retain the existing 41⅔-millisecond interval to damage. The other heroes release on the opening frame.

The Ranger’s opening arrow previously hung beside the bow for 125 milliseconds. Four drawings now show the release, string recoil, lowered bow and settling wrist at 62.5-millisecond intervals. The longest single drawing held during an active strike anywhere in the roster is now 83⅓ milliseconds.

*Recording not kept in the public repo: 2026-11-29-strike-timing.gif, All 23 heroes striking together, first standing and then walking, with a millisecond clock. It stays on this PC in the local ref refs/archive/codex/playability-and-progression.*

## November 29 crypt and sprite repairs

The Copper Merchant's manual crypt button cracks his whip. His other hand keeps holding the ingot while the independent Medium Quality Copper weapon handles its own shots. Field Studio uses the same lash drawing as the playable crypt. This recording shows Praetorian's earlier rising cut beside his scutum. Templar cuts downward with his sword arm attached at the breastplate.

*Recording not kept in the public repo: 2026-11-29-crypt-strikes.gif, Previous and revised standing and walking strikes for the Copper Merchant, Praetorian and Templar. It stays on this PC in the local ref refs/archive/codex/playability-and-progression.*

Sentinel's shield keeps its lower rim during the bash. Swordbearer's curved shield and mail continue past the moving sword elbow. Aurelia's shoulder feathers and greaves hold their shape in the cut. Wraith keeps both eyes inside the veil through the glide, cut and return.

Footman's shield tapers to a point above the boot. His thigh plates remain visible beneath the overlapping waist plates when he thrusts. Berserker's axe hands turn separately around the wolf pelt. Bramwyn's casting hand releases the leaf while the full cloak, both boots and the staff follow the current step.

Seraphine's breastplate and sash continue behind the sword arm. Her shield rim follows the shoulder dip during the walking cut. Eldrin casts from the cuff of his travelling robe and keeps his staff planted. Lyra's release, string recoil and settling wrist use the same hood, hips and boots as the current step. The last bow position comes directly from her carrying pose.

The final check exercised all 13 heroes against a skeleton in a normal crypt, standing and walking in both directions. Across 52 encounters, the game selected all 456 expected strike and return drawings. The Frostfell recordings also cover idle, travel, death, the departing soul and the transition back into the loop.

## Strike direction

Aurelia's sword starts above the forward shoulder, crosses the target, and finishes below her hand. She draws the hilt in towards her belt and turns the blade partly end-on as she raises it back to guard. Cassian's gladius clears the upper rim of his scutum and cuts down its outside edge. He withdraws the point low, close to the shield.

Shadow and Wraith make their second knife cut during the attack. Its tip extends forward and down below the lead knife, then both hands draw back into guard. The recording runs at game speed and includes the transition into the next attack.

*Recording not kept in the public repo: 2026-11-29-strike-direction.gif, Previous and revised standing and walking strikes for Seraph, Praetorian, Shadow and Wraith. It stays on this PC in the local ref refs/archive/codex/playability-and-progression.*

## Reproduce the field check

Run `node tools/field-third-capture.mjs paladin both refined` from the repository root. Substitute any roster ID for `paladin`. Each packet contains the mirrored native frame sheets, the moving-strike matrix, death and soul timelines, a recording of diagonal travel and a manifest of the frames actually selected by the Game. [Capture instructions](../tools/field-third-capture.md)
