# K-1 final review (full P0 build, branch tip 2d93e2a)

Evidence: device check at 390x844 with touch (device.js, 1 life to a death at 17, 12 years, 5 minigame types, screenshots in out/fin), `node tools/smoke.js --report` (300 lives, 30 assertions pass, two sample logs). Limited by the usage budget: I played one short life by script and read two long logs; I did not play the adult years by hand.

## What a stranger feels
- **First ten minutes: good.** The header (stage, law, Big pips), the dossier look, "Nothing urgent. Childhood is patient, too." and stat chips with GOOD/BAD stamps read well and fast. Childhood gives yard fight, slingshot, memory, sneak and safe in 12 years: variety is real. The "why" line works: "Bigger than you. A lot bigger. The mark kept the wallet and gave you a lesson." is exactly the legible failure I asked for.
- **Across a life: it thins out.** The logs show the same lines again and again, and the adult years read as upkeep (debt, strength loss, obituaries) rather than a climb. The recurring-people idea is present but drowned by noise.

## Top ten fixes for fun (ordered)
1. **Year-beat repetition (data-text.js, world.js).** Sample logs: "Report card: A solid B. Your mother framed it and then hid the frame. Pocket money: $x" on 8 of 9 consecutive years; "Extra patrols on the Strip" ages 7, 10, 11, 13; "A quarrel on a street corner: ..." in every decade. Fix: report card only on change of grade or every 3rd year, a pool of 4 lines per grade; beat picker keeps a 6-year no-repeat memory per beat id (same rule as stories).
2. **Obituary spam (world.js, data-text.js).** Age 11-12: "Remy DeLuca, capo, dead at 54", "Pavel Volkov, don, dead at 98", all ending "Seven mourners and one informant." Strangers dying in a child's log means nothing, and the one joke repeats. Fix: only announce deaths of people the player has met or a family's Don/Underboss; 5 variants of the tail line; no ages above 90 for "dead at".
3. **Debt-loop endgame (core.js, tune.js).** Both sample lives end with 8-15 years of "You paid $524 of the $5,951 you owe. The rest is waiting." and "Your knees have opinions" and nothing else. That is the last third of the retelling. Fix: debt should create an event (a collector, a favour, a job offer) every 2-3 years, not a line per year; cap collapsed repeats into one line "Three years of debt" per block.
4. **The climb is not visible in logs: 145 of 300 lives join no family, and in the family-run sample only 4 of 155 members reach rank 1 (tools/smoke.js report, "highest family rank").** Either bots are poor (likely) or promotion is too slow. Fix (families.js, tune.js): lower the Soldier requirement (rankJobs 3 to 2) and make the report print the same stat for a competent bot (always Do it, no refusals), so the owner sees whether a human can rise in time.
5. **Death by hired gun is 70 of 300 deaths, with one sentence (data-text.js).** "Shot in an alley by a hired gun / Shot by a hired gun / Shot in the back by a hired gun" is a third of all violent endings. Fix: 6+ causes keyed to the cause chain (who: the family's name, why: the deed), e.g. "Shot outside {place}. The {fam} sent flowers."
6. **Death is not announced (game.js).** The test life died at 17 on an ordinary "Mug someone / BAD" sheet with HP 0 and a Continue button; the certificate comes only after the tap. Fix: when HP reaches 0, the outcome sheet gets a red DEAD stamp and the button reads "Face it".
7. **Stray chip "Cash Gia -10" (game.js).** After the age-5 table-tilt the stamp row shows "Cash Gia -10" in green: an opinion change is rendered as a cash chip with the pupil's name. Fix: opinion chips should read "Gia thinks less of you" or be hidden for children.
8. **Quiet adult years have no hook (events-adult.js, world.js).** The sample logs for ages 13-40 are only beats plus report cards. Make sure the Crossroads offers and echoes actually fire in non-scripted lives: add to the report "offers fired per life", "echoes fired per life" with targets 1-3 and 3-6, and fail the assertion if lower.
9. **First crime is lethal for some starts (moves.js, tune.js).** A 17-year-old died from a failed mug at 15 HP; with str around 33 mug has about a 17% chance. Within owner harshness, but the first attempt should punish, not kill: cap damage of a first-ever crime failure at 40% of current HP (hospital stay instead).
10. **Cast people in log text are plain (game.js, css).** Names appear but there is no tap to see who they are in the log (person card is P1). Make names in the log tappable to the cast chip sheet: one list line "Gia · pupil · hostile" suffices.

## BLOCKER
None. No page errors; every life ends in a certificate.

## MAJOR (beyond the top ten)
- **M1. Certificate/layout check (css/style.css).** My audit finds one horizontal overflow: the rotated DECEASED stamp (x -55..366 on a 390 screen). Decorative, but allow no body scroll: `overflow-x: hidden` on `.cert-wrap`.
- **M2. Sheet transition ghost (css/style.css).** In one capture "CRIME" and "CLOSE" text from a closing sheet showed through the stat grid and nav buttons: a leftover transition frame. Fix: hide the sheet at `transitionend` or use `visibility`.

## MINOR
- Name input is 40 px high and a 13 px checkbox exists on the start screen (game.js): raise both to 44 px.
- The first sheet shows four tiny stat lines under the title; fine, but the "Nothing urgent" nudge repeats every childhood year: vary 4 lines.
- Pocket money $3-8 a year is too small to matter: either raise to $10-20 or hide the line.
- `soul` median -62 in bot lives shows the shop-theft and mug moves cost heavy soul. Fine for bots, but check a human life ends with a mix (tools/smoke.js: add a "kind bot").
- Report tail: add "most repeated log line" (top 5) as an assertion: no line above 8% of all log lines. It would have caught fixes 1 and 2.

## Verdict
The game is playable and the voice survives contact with the build. It is not yet one a stranger retells: the content that makes lives different (people, echoes, offers) is buried by repeated filler. Fix 1-3 and 5 first; they are data changes of an hour.

## Sign-off (branch tip 8925a87)

Checked: a device run at 390x844 (one scripted life) and the `--report` sample logs and death list.

**Fixed (verified):** report cards vary and no longer print every year; obituaries are for Dons and people met, with new tail lines ("The flowers arrived before the news did"); the beats no longer repeat inside a block; the debt line is gone from the samples; the hired-gun deaths now name the family and the method ("Cornered in an alley by the Delacroix: a bomb under the car"); the DEAD stamp exists; the stray "Cash Gia" chip is gone; the start-screen name input is now 44 px.

**Still open:**
1. **The late game is a ledger.** Ages 59-67 in both samples read "Strength -1. Your places and rackets paid $1,000. Rent, food and the usual: $1,200." every year. Collapse into one line per five years and give old age 2-3 real events (an old rival, a grandchild, the will). Owner: world.js, events-adult.js, data-text.js.
2. **Violence nearly vanished.** Violent deaths are about 15 of 300 now (the rest are natural), and "families joined" in the sample is steady. The hit fix was right, but a stranger now meets almost no mortal danger before 50. Raise the chance a little for lives at standing 3+ with heat 50+. Owner: world.js, tune.js.
3. **Layout:** the red DEAD stamp (`EM.stamp dead lg`) overflows its box, and the certificate form rows (`cf-row`, `cf`) are measured at x -176..0, so they are partly off screen at 390 px. Check by eye. A 13 px checkbox remains. Owner: css/style.css.
4. Add the "most repeated line" assertion to tools/smoke.js so repetition cannot return.

**Three things the owner should look at first when playing:**
1. Ages 5-17 on the phone: do the yard, slingshot and school years feel quick, funny and never empty?
2. The first adult year after 18: do the three offers and the goal line tell you what to do, and does a failed crime hurt without killing at once?
3. The last 15 years of a life that reaches 60: is it boring, and does the certificate make you want a second life?

No BLOCKER. Signed off for a playtest by the owner.
