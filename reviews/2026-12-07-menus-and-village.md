# Menus, the start and the village: review, 7 December 2026

Scope: everything around a run, not the run itself or the maps. The title, the hero menu, the
village, the trial screen (destination and challenge), the Armory, the Codex, Records, Options, the
pause menu and the results. Each screen was read in code and looked at in a browser on a fresh save
and on the unlocked debug save, at 1280 x 720 and on a phone held upright (390 x 780).

The test suite was not run. Screens were only looked at.

## The way in, as it stands

- First launch: BEGIN ADVENTURE starts the Knight's first night at once. Good.
- After it: results, RETURN TO VILLAGE, the gate, the trial screen with the focus on BEGIN.
- Later sessions: title, hero menu, village, destination, challenge, BEGIN.

## Fixed in this pass

1. **The village had no way to the upgrades.** It is where the gold is spent, yet the Armory was
   reached only from the title or a run's results: from the village that was Esc, Esc, UPGRADES.
   The lodge is now the Armory's door, a fifth stop (key 4, "Upgrades"); RETURN TO VILLAGE comes
   back to that door.
2. **The stops' keys were not shown.** Each button along the foot now carries its number (1 Trade,
   2 Gamble, 3 Inventory, 4 Upgrades, 5 Set out). Set out moved from 4 to 5 so the way out stays last.
3. **The key line could not be read** over the fence (dim blue on the town). It now stands on a dark
   plate, as does the first visit's welcome, which moved to the top where it covers no sign and
   says what the village is ("Your village between runs. Pick a stop below, or walk there.").
4. **A stop asked for twice is reached at once.** Pressing its key or button again on the way skips
   the rest of the walk, so a returning player is out of the gate in two presses.
5. **START RUN did not start a run.** The title's button now reads PLAY.
6. **The Controls page printed "1?6"**: the plain font has no en dash. The font now draws a dash
   it lacks as a hyphen, which also mends the run shop's "1–3" line and the gear preview.
7. **The Controls page said nothing of the village.** It has a line for each device now.
8. **The trial screen's descriptions were pale words on a pale sky** in the Sunscorch and the
   Frostmarch. They stand on a dark plate.
9. **The Armory's first line was jargon** ("First grant +75 gold · 0/10 counted kills"). Now "A gift
   of 75 gold for your first kills · 0/10".
10. **The Codex offered "ENTER exclude" where Enter did nothing** (a new save has no exclusion
    slot). The word shows only on a weapon Enter would switch.
11. **Records told two things twice** (Heroes and Heroes recruited, Evolutions and Evolutions
    found). The second of each is gone.
12. **The village panels' hint** ("The arrows choose a thing. Enter trades.") read oddly on the
    inventory. Now "Arrows pick an item. Enter chooses what to do with it. Esc leaves."

## Left for the owner

- **PLAY AGAIN on the results.** The fastest way back into a night would be a third button there.
  A test records that the results lead only to the village on purpose (28 November), so it was not
  added. Say the word and it is a small change.
- **UPGRADES or Armory.** Buttons say UPGRADES, the screen is The Armory, the village sign is
  Armory over a button that says Upgrades. One name everywhere would be cleaner.
- **Options holds two owner's tools.** BONE KING (floating or legged) and WEAPON SOUNDS (opens the
  sound lab page in a new tab) mean nothing to a player. Hide them in a release, or move them to the
  developer panel.
- **The challenge step puts MUSIC beside BEGIN**, as wide as the step's main button. It belongs in
  Options and the pause menu, where it already is.
- **A phone held upright shows the village as a strip** between two bands of dark wood, and the
  Armory and Inventory signs both stand at the screen's left edge.
- **Records' "Win stars 0/184" and the title's "RECORDS 6%"** are not explained anywhere a new
  player would look.
- **Enter does nothing in the village away from a stop.** It could go to the nearest one.
- **The inventory panel's header says INVENTORY twice** (its name, and its count on the right).
