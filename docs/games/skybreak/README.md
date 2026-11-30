# Skybreak

[Source](../../../src/games/skybreak/) | [Controls](../../../CATALOG.md#skybreak) | [Shared contracts](../../architecture.md)

A vertical arcade shooter with two image-based Canvas 2D appearances. The [artwork guide](../../../src/games/skybreak/art/README.md) links the detailed [coastal sortie brief](../../../src/games/skybreak/art/coastal-sortie/README.md).

## Theme modes

**Arcade · Aurora Fleet** gives the coastal sortie a detailed arcade fleet, distinct aircraft silhouettes, pixel reefs, scrolling sea currents and matching supply capsules. **Deluxe · Tempest Coast** reinterprets that fleet with newly painted metal aircraft, illustrated supplies and reactor housings, a separate detailed fortress hull, and a continuously scrolling coastal sea. The same ivory fighter and colored hostile roles carry through both directed modes.

## Functional presentation

The scenery passes beneath the aircraft in the direction of flight, with faster cloud layers establishing altitude. Offshore detail stays near the margins, leaving open water for projectile gaps, attack preparation and evasive movement. The coast, clouds and shadows are decorative; the world projection, physical circles, formation timings and movement rules remain the same across modes. The [coastal sortie brief](../../../src/games/skybreak/art/coastal-sortie/README.md#direction-and-functional-composition) owns the specific visual identities, travel contract and artwork layout.

Banking and evasive rolls transform complete aircraft images. Distinct wings and fuselages help separate light scouts, crossing raiders, heavy bombers and fast interceptors. Supplies use matching gold, violet and green capsules with readable icons. The fortress hull carries armor rather than baked targets: its separate engine housings follow the actual moving weak points, while the central reactor and tactical warnings stay visible above the hull. Translucent protection and impact cues preserve aircraft silhouettes and turbine detail.

World scenery uses active run time, so pause freezes travel and a theme replacement resumes at the current sortie time. Reduced motion freezes scenery, clouds, propeller/exhaust animation and banking while retaining physical movement, immunity, recharge and attack cues. Both directed themes prepare and validate their complete image bundle before activation. Drawing failure pauses the retained sortie and restores Aurora Fleet. The renderer remains Canvas 2D.

![Tempest Coast: painted aircraft and coastal scenery in active flight](preview.webp)

## Operation Iron Tempest

A complete flight lasts about 2–3 active minutes, with a hard 168-second limit. Fifteen formations arrive between 1 and 100 seconds. Straight wings fire aimed singles, diagonal crossings close from alternating sides, swooping bombers fire slow tridents, and narrow interceptors fire faster aimed pairs. Bombers and interceptors show amber muzzle cells filling before their volleys: three for the trident and two for the pair. Aim tracks the player until release. Their preparation window is preserved when they enter or regain firing space, so an expired offscreen timer cannot cause an immediate volley. After 65 seconds enemy firing intervals shorten by 15%. Escaping aircraft give no score. Defeating them awards 100 / 150 / 200 / 300 points by type.

Supply drops arrive on fixed deadlines, independent of kills or chance. They drift downward at 80 world units/second. Each collection awards 100 points:

| Pickup | Appearance | Effect |
| --- | --- | --- |
| Power | Gold double chevron | Gun II adds a center shot; Gun III also shortens cadence from 0.14 to 0.105 seconds. Further power pickups award 250 extra points. |
| Spread | Violet branching arrows | Adds two diagonal shots for 24 active seconds. Collecting another refreshes the duration. |
| Repair | Green cross | Repairs one of the current aircraft's three hull points. At full hull, awards 250 extra points. |

The player starts with three aircraft. Losing hull grants 1.15 seconds of immunity. Losing an aircraft restores hull at the starting position, clears hostile rounds, restores roll readiness, lowers forward fire by one level, removes spread, and grants 2.5 seconds of immunity. Lives do not increase. A fresh roll press grants 0.65 seconds of immunity and recharges in 5.5 active seconds. Holding its key never queues another roll. A compact bar beside the aircraft fills during recharge and reads **ROLL READY** when available, with a brief outline when readiness returns. Near the lower boundary it moves above the aircraft. The cockpit dot marks the physical player position. Blinking and a cyan ring show protection; a short edge flash and a separate damage sound distinguish player damage from enemy impacts.

Movement is immediate at 300 world units/second, with normalized diagonals and proportional drag strength. The physical world is 480×800. Small authored collision circles remain independent of decorative wings and glow. Shared relative swept-circle math accounts for movement of both endpoints. Each projectile resolves its nearest living target once.

## Iron Tempest

The armored flying fortress arrives at 112 seconds. Its three-second entrance protects it from damage and suppresses firing. Its broad armor is decorative; the glowing central reactor and two moving engine nacelles are the hittable circles. All three reduce one 420-point hull, displayed with phase and attack warnings. After entry they remain vulnerable during both preparation and recovery; **Keep firing · Aim for the lights** reinforces this between attack warnings.

It cycles three readable patterns:

1. **Fan volley:** seven slow rounds spread downward with gaps. Dashed rays show the spread before release.
2. **Target lock:** both engines fire three aimed rounds toward the player's position captured at charge start. Dashed lines and a target ring mark that fixed position. Moving after the warning avoids the lock.
3. **Lane barrage:** three marked vertical lanes receive four rounds each. The next barrage alternates the lanes, leaving broad safe corridors.

At half hull, fans widen to nine rounds, aimed rounds accelerate, charge shortens from 1.1 to 0.9 seconds, and recovery shortens from 1.7 to 1.1 seconds. The fortress continues its slow lateral movement. Contact with its weak points damages the player; decorative armor does not.

Destroying it awards 5,000 points and clears hostile objects. A 2.8-second destruction state in the simulation drives the bounded explosion sequence. Movement remains available during destruction. Victory then awards 1,000 per remaining aircraft plus 250 per hull point. Results show score, flight time, kills, supplies, and the survival bonus. Losing all aircraft or reaching the time limit with the fortress alive ends in defeat. Damage on the kill step resolves before victory.

## Presentation and source ownership

The HUD separates three spaced hull segments from the remaining lives count, with a warm warning at critical hull and a numeric hull readout for assistive technology. Sortie time uses minutes and seconds against the time limit. On narrow screens the brand and score stack beside hull, lives and Pause. The portrait field stays centered; relative drag displacement uses CSS pixels. Holding a movement pointer fires, and a second touch can roll.

Aircraft, supplies and weak-point housings are committed images; nacelle rings remain semantic overlays. Particles are capped at 180; fortress destruction adds nine analytic fire blooms. The tactical Canvas layer supplies firing preparation and roll readiness across all modes. Reduced motion also suppresses ocean drift, roll spin, particles, the roll-ready outline and damage flashes; attack lanes, muzzle cells, recharge and immunity cues remain visible.

Dry gun-port transients and compact mechanisms keep forward fire beneath thin-metal ricochets and burning-fuel explosions. Boss armor rings in a lower plate register; hull damage buckles and strains the aircraft, while a lost life produces a longer muffled blast. Rolls sweep slipstream air around a low airframe resonance. Radar pings, dissonant target-lock warnings, low cannon releases and the fortress rupture have separate roles. Clean cockpit intervals announce supplies and defeat with a delayed answering tone; filtered brass builds through a root, fifth and octave for victory. `sound-recipes.ts` and `sound.ts` own the palette and restrained world-space stereo placement through the [shared audio owner](../../architecture.md#sound).

| Responsibility | Owner in `src/games/skybreak/` |
| --- | --- |
| Balance, supply deadlines, collision sizes and formations | `content.ts` |
| Sortie, weapons, roll, boss patterns and scoring | `game.ts` |
| Appearance definitions and sheet validation | `themes.ts`, `assets.ts`, `art-pack.ts`, `art/` |
| Canvas sprite drawing, ocean scenery and bounded effects | `presentation.ts` |
| Coastal tile travel and renderer contract | `scenery.ts`, `presentation.ts`, `flight-presentation.ts` |
| Recipes and cue policy | `sound-recipes.ts`, `sound.ts` |
| Menus, HUD and styles | `ui.ts`, `style.css` |
| Action translation and session composition | `input.ts`, `app.ts` |

## Local verification

The [game invariants](../../../tests/unit/games/skybreak/game.test.mjs) cover pickups, respawn, boss patterns and scoring; [art checks](../../../tests/unit/games/skybreak/art.test.mjs) cover image roles, decoded dimensions, frame contracts and continuous coastal tile coverage. The collection [startup smoke](../../../tests/browser/app/startup.spec.ts) verifies Arcade readiness and starting play. Use the [shared verification guidance](../../architecture.md#local-verification).
