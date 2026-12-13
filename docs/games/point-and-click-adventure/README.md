# The Thirteenth Guest

**Arcade: Blackthorn by Candlelight · Deluxe: Blackthorn Nocturne · collection ID `guest`.** A complete short point-and-click case with painted Gothic rooms, complete character cels and illustrated investigative tools. Select **The Thirteenth Guest** in the collection and press **Play**, or **Continue saved adventure** to resume this browser’s saved case.

![The Thirteenth Guest · Deluxe: Wren reaching the high grille with the extended brush](preview.webp)

Blackthorn Castle, 1889. Percival Wren, Consulting Detective of Unnatural Affairs, has been hired to clear a troublesome haunting. Investigate physical clues, question an eccentric household, and work out why the ghosts seem more worried about your client than about you. The kit is brass, leather, glass and candlelight. No deaths, timed conversation choices or irretrievable essential items interrupt the investigation.

## Playing the case

Click a person to talk, an object to investigate or collect it, or a doorway to enter. Hover or keyboard focus names the action before activation. Click the floor to walk. Wren walks around furniture and people, stands beside speakers and faces them. He can pass through floating spirits. Doorways place him just inside the matching entrance, facing inward.

Most actions happen when Wren arrives. Using the extended brush, testing the clock and disconnecting it take effect when the tool or hand makes contact. Click elsewhere, press X or open Inventory or Casebook to interrupt. Before contact this cancels the action. Afterwards Wren keeps the result and can move straight on. Inventory combinations and tools used on themselves work where he stands.

The scene stays visible across the viewport. The illustrated satchel and book at the top of the screen open **Inventory (I)** and **Casebook (B)**. Their labels remain visible for touch and keyboard users. Inventory and notes open as dismissible panels; dialogue and conversation choices share one place over the scene. How to play lives in the shared Settings screen. Close dismisses a panel; I / B also toggle their panels. Cancel (X) appears only while an inventory item is selected.

| Control | Action |
| --- | --- |
| Click or tap a scene target | Walk to it, then perform its named action |
| Inventory → item → scene target | Select an item, close Inventory and use it once |
| Inventory → Combine items → first item → second item | Combine without leaving Inventory |
| I / B during play | Open Inventory / Casebook |
| X during play | Put away an item, stop walking or interrupt an action |
| Tab, Shift+Tab, Enter or Space | Navigate and activate native scene targets, inventory and conversation controls |
| Next / Continue | Advance a spoken line |
| Skip scene | Complete the current scene’s story result immediately |

Inventory shows each item’s description. Clicking an item selects it and returns immediately to the scene. **Combine items** is visible from the moment Inventory opens; choose it before selecting a pair. Combination selection, cancellation and success or failure feedback stay inside Inventory. Unsuccessful combinations consume neither item, and successful recipes replace their inputs in the same list. A successful combination returns to normal item selection, ready to equip the resulting item. An unsuccessful attempt stays in combination mode for another pair. Closing Inventory abandons an unfinished combination. The spirit lantern has one occupant and explicit open, drawn, closed and sealed states. Reveal a loose spirit or weaken a strong one, then use the bellows. **Close lantern shutter** and **Sound tuning fork** appear beside the feedback when those actions become relevant. A premature note still releases the spirit nearby so you can retry.

The kitchen has separate targets for the high service cleanout and its reachable clock control. Clearing the upper grille frees the lower lever; the clock control then tests the mechanism and disconnects its drive.

The **Casebook** opens as a readable evidence collection. Choose **Connect clues**, select two evidence cards, then **Make deduction**. Supported conclusions appear with their supporting pair; undiscovered conclusions are not offered as answers. Both independent investigation threads must support their conclusions before the confrontation becomes available. Selection and submission controls remain visible while evidence scrolls.

A new case opens Professor Vale’s letter requesting Wren’s visit. The complete letter is already in the Journal when **Begin investigation** dismisses it. It remains available for rereading, including when continuing an older case with a partial opening transcript.

The **Journal** lists titled conversations and scenes, newest first, with their locations. Expand an entry to read its dialogue in spoken order. Search matches people, locations, topics and dialogue words. Identical repeated conversations are kept once; changed answers remain separate entries. Only displayed spoken lines are recorded, so skipping a later scene never reveals unread dialogue. Received documents are recorded in full. History retains up to 128 distinct entries, preserving the introductory letter. Older saves preserve their flat transcript under “Earlier conversations” without inventing missing context.

Each character’s greeting plays once per case. Later conversations open directly at the available questions, including after continuing a saved case. Questions disappear after their current answer is completed. A parent question remains available while any follow-up is unexplored; reopening it goes straight to the remaining questions without repeating its answer. **Back to other questions** leaves a branch early, and exhausting a branch returns to its parent automatically. Changed circumstances can reopen a question with a new answer. When a character has nothing new to say, the panel says so and offers **End conversation**. Answer history survives saving independently of the journal’s retention limit. Older saves recover exhausted answers from their titled journal entries where available; a contextless legacy transcript is kept without guessing which questions were completed.

See the [shared controls and menus](../../../CATALOG.md) for pause, fullscreen, sound, restart and collection navigation. Focus can move between every investigation panel without pausing; leaving the game suspends the session.

## Interaction and feedback policy

Keep exploration in the scene. This case has no hint service, objective HUD, global instruction banner, reveal-all control, decorative room-entry captions, separate Help view or manual save button. Hover/focus labels describe the targeted action. Observations, dialogue and meaningful results supply clues; walking, approaching and cancelling do not narrate themselves or open a Cancel panel. Clear old feedback when a new world action starts. Evidence is stored in the Casebook without appending system acknowledgements to observations. Keep inventory results in Inventory and deduction results in the Casebook, next to the action that caused them. Keep controls documentation in Settings and equipment properties with the inventory items, without appending the next puzzle solution to each result.

The existing renderer respects the system reduced-motion preference without an extra settings checkbox. Both presentations communicate walking, reaching, lantern operation and puzzle-object changes through authored images. Cosmetic motion freezes while paused, and reduced motion suppresses decorative drift, dust and light flicker. See the [artwork contract](../../../src/games/point-and-click-adventure/art/README.md). See the [point-and-click genre guidance](../../../.agents/skills/arcade-lab/references/genre-guidance.md#point-and-click-adventure) for reusable design considerations.

## Progress and saves

Autosave runs after completed interactions, movement, conversations and scene endpoints. Saving waits through walking, contact and recovery, and through partially read scenes. Pausing or switching themes preserves the exact stage of an action. Skipping and normally completing a scene commit the same story effects.

This game is the collection’s local-persistence exception. A browser mount is still fresh; continuation is an explicit title-screen action. **Resume** continues the currently paused session. **Play** and **Restart** begin a new case. The save envelope holds the latest snapshot and one previous distinct snapshot, which subsequent progress replaces. **Continue saved adventure** loads the latest valid state. **Recover backup adventure** appears only when the latest state is unreadable and the backup is valid. Normal startup never offers both. It is a rolling recovery point, not a permanent archive of the previous playthrough.

The local key is `arcade-lab:thirteenth-guest:v1`. The envelope validates schema, story identity, content revision, known IDs, inventory ownership, geometry and important puzzle invariants before installing state. It excludes input, queued commands, active dialogue, audio, presentation and DOM state. Unknown versions and unreadable data remain intact. A valid backup can still be loaded if the current snapshot is damaged; that visit does not overwrite the damaged envelope. The game checks a new envelope before writing it. An exhausted key request without the household key invalidates that snapshot. A save warning stays visible in the game header and menus while play continues. Transient write failures can retry on further progress or Resume. Writes compare against the value last observed by this session and refuse a detected change from another tab. There is no server, cloud sync or account requirement.

## Source ownership and adaptation

All adventure-specific code lives in [`src/games/point-and-click-adventure/`](../../../src/games/point-and-click-adventure). The mechanisms remain local to this foundation rather than expanding the shared engine into a narrative framework.

| Owner | Responsibility |
| --- | --- |
| [`content.ts`](../../../src/games/point-and-click-adventure/content.ts) | Targets, inventory definitions, evidence, conclusions, facts and scene text |
| [`layout.ts`](../../../src/games/point-and-click-adventure/layout.ts) | World and room bounds, solid footprints, door landings, stances, facing, hit areas and draw anchors |
| [`actions.ts`](../../../src/games/point-and-click-adventure/actions.ts) | Contact and recovery times, committed facts, feedback and sound cues for staged actions |
| [`game.ts`](../../../src/games/point-and-click-adventure/game.ts) | Pure command dispatch, pending approaches, inventory transformations, spoken responses, story effects and victory |
| [`conversation.ts`](../../../src/games/point-and-click-adventure/conversation.ts) | Speakers, greetings, topic trees, prerequisites, replies, effects, stable keys and transcript migration |
| [`navigation.ts`](../../../src/games/point-and-click-adventure/navigation.ts) | Routes through connected rectangular floor cells and projects floor clicks |
| [`content-validation.ts`](../../../src/games/point-and-click-adventure/content-validation.ts) | Geometry, connectivity, reciprocal doors, conversation, evidence and contact diagnostics |
| [`journal.ts`](../../../src/games/point-and-click-adventure/journal.ts) | Conversation entries, duplicate suppression, search and migration of older transcripts |
| [`save.ts`](../../../src/games/point-and-click-adventure/save.ts) | Stable snapshots, validation and reconstruction of durable state |
| [`storage.ts`](../../../src/games/point-and-click-adventure/storage.ts) | Browser storage, rolling backup, conflict detection and failure feedback |
| [`interaction.ts`](../../../src/games/point-and-click-adventure/interaction.ts) | Current target names, inspection text, action labels and semantic commands for mouse, touch and keyboard |
| [`ui.ts`](../../../src/games/point-and-click-adventure/ui.ts), [`style.css`](../../../src/games/point-and-click-adventure/style.css) | Native scene targets through the uniform world transform, contextual controls, dismissible panels and focus preservation |
| [`input.ts`](../../../src/games/point-and-click-adventure/input.ts) | Shared action-button bindings and floor-click translation through the uniform world transform |
| [`presentation.ts`](../../../src/games/point-and-click-adventure/presentation.ts) | Shared Canvas composition for Arcade and Deluxe, complete character cels, stateful props, cosmetic motion and the uniform world transform |
| [`scene-art.ts`](../../../src/games/point-and-click-adventure/scene-art.ts) | Room-specific sprite lighting and native-resolution graded sheets, prepared on room entry without pixel readbacks |
| [`sound.ts`](../../../src/games/point-and-click-adventure/sound.ts) | AudioBits recipes, cue admission and shared audio lifecycle composition |
| [`app.ts`](../../../src/games/point-and-click-adventure/app.ts) | Synchronous mounting, shared host/menu/focus owners, fixed stepping, saves and disposal |

To adapt the foundation, replace the typed room/cast/item/evidence definitions and authored scene text together with their story rules in `game.ts`. Update the validation dependencies and give a different adventure its own story identity and save namespace. Presentation roles, crops, anchors and validation live in `art.ts`, with drawing in `presentation.ts`; logical geometry lives in `layout.ts`. Deluxe's lazy artwork definition lives in `deluxe.ts`, with its local [brief and export contract](../../../src/games/point-and-click-adventure/art/DELUXE.md). Each room carves the solid footprints once with clearance for Wren. Movement, restored positions, doorway landings and debug views use the resulting cells. The renderer skips unchanged frames when paused, at victory or idle with reduced motion. It still responds to viewport, pose and system motion changes.

The scene uses native buttons. Neighbors share the gap between their hit areas when touch padding would overlap. Hover and keyboard focus position a single preview inside the scene using the button’s accessible name. Journal search refreshes the results alone. A journal entry keeps its expansion state by object identity and creates its transcript when opened.

The pure rules accept semantic commands and emit semantic audio cues. No rule depends on DOM focus, animation completion, sound completion or frame rate. The browser session owns scheduling and storage, while decorative time belongs to presentation. Selecting a tool, a journal view or evidence cards is UI state, not story progression.

### Authoring a response or action

Keep the topic ID and any variant key stable when editing a question. Preserve old journal titles and reply prefixes in the migration path before changing the words they match. A scene’s ID connects its lines to the same completion effects whether read or skipped. The optional whisper coda follows the release fact.

For physical actions, register the stance against the contact cel in each theme. The clock has a second stance for the lowered handle. Use the fixed step in `game.ts` to advance the action, apply the fact and issue the cue once. The renderer reads the committed state for the contact pose. Ordinary reaches and lantern gestures come from the executed interaction and have no gameplay delay.

## Review a scene

Run `pnpm review:guest` to list fixture URLs, targets, owners, artwork sizes and anchors for inspection. Check [artwork exports](../../../src/games/point-and-click-adventure/art/README.md#check-exports-without-writing) after changing source sheets. The [review command](../../../scripts/review-guest.mjs) can start a temporary Vite server and Chromium, issue one semantic action, print the state as JSON and optionally capture a frame. It uses the same [development fixtures](../../../src/games/point-and-click-adventure/review.ts) as interactive review.

```sh
pnpm review:guest gallery --target portrait
pnpm review:guest kitchen --target tube --item longBrush --deluxe --until contact --capture /tmp/guest-contact.png
pnpm review:guest clock --target clock --until before-contact
pnpm review:guest kitchen --target tube --item longBrush --geometry --steps 16 --deluxe --capture /tmp/guest-walk.png
```

The command stops at arrival by default. Use `--until` for a milestone or `--steps` for a count from dispatch. For real input, run `pnpm dev`, open the printed origin with `/the-thirteenth-guest/?adventureReview=kitchen` and select **Review fixture**. This uses an isolated, validated in-memory save. Play and Restart still start a new case. Only the development build enables the query parameters and review bridge.

| Fixture | Starting point |
| --- | --- |
| `evelyn` | Hall before the first greeting |
| `kitchen` | Extended brush assembled, high cleanout still blocked |
| `clock` | Grille open, lever ready to test |
| `gallery` | Clock disconnected, vent evidence undiscovered |
| `bell` | Ward restored, empty lantern ready for the Guest |

Add `&adventureDebug=pivots` for geometry with character baselines and Wren’s current pose. Green outlines show walkable cells, red outlines show solid footprints and Wren’s clearance, red shading marks excluded floor, yellow dots show approaches and orange dots mark entrance landings. White marks show Wren's feet and path. Cyan rectangles show logical target bounds and dashed pink outlines show actual DOM buttons after touch padding. Using `?adventureDebug` alone draws geometry **with normal saving**.

During fixture play, `window.__guestReview.state()` returns a detached view of the room, target IDs, world coordinates, viewport hit boxes, inventory, facts, movement, staged action and dialogue. Use `pause()` and `play()` on that object to hold and release automatic stepping. `reset()` restores the starting fixture. Dispatch, reset and stepping hold the simulation clock. The game’s pause menu still requires Resume.

```js
const review = window.__guestReview
review.reset()
review.dispatch({ kind: 'target', target: 'tube', verb: 'use', item: 'longBrush' })
review.step(16)
review.stepUntil('arrival')
review.stepUntil('before-contact')
review.stepUntil('contact')
review.stepUntil('action-end')
review.stepUntil('idle')
review.play()
```

Each step uses the normal fixed update. `stepUntil` accepts the milestones above and `dialogue`. It returns the reached flag, step count and resulting state. `before-contact` stops one update before the effect, `contact` includes it and `action-end` waits for recovery. It stops if the goal needs further input or exceeds the bound. For a hit-testing or focus issue, repeat the action with real controls. See [point-and-click authoring](../../../.agents/skills/arcade-lab/references/point-and-click.md).

## Story and presentation

- [Story and puzzles](story.md) owns the mystery, cast, dependency graph, recovery rules and art direction. It describes the implemented case and contains spoilers.
- [Design references](research.md) records the sources and rationale relevant to maintaining or adapting this adventure.

The case includes five connected rooms, four speaking NPCs, two investigation threads, evidence-backed deductions, an improvised inventory puzzle, ghost containment, a confrontation and a complete ending. It uses explicit story handlers rather than a scripting language.

Arcade replaces the temporary Prototype and remains the fresh-launch default.
**Deluxe: Blackthorn Nocturne** reinterprets the same cast and castle as a cinematic
Gothic diorama, with sculptural faces, tailored wool, polished wood, engraved
bronze and sea-glass spirits. All five rooms, character/action cels, the eight-cel
walk, puzzle objects and inventory equipment have their own Deluxe artwork.
See the [Deluxe brief and asset contract](../../../src/games/point-and-click-adventure/art/DELUXE.md).

The title and pause menus expose both themes. Switching retains the case,
inventory, conversation and approach state; the selection survives a restart
within the mounted session. The active theme remains available while a candidate
loads, trial-draws and replaces the visible icons. Play, continuation and Resume cancel a pending replacement.
Required initial artwork gates Play and saved-case continuation, with retry and
collection navigation available on failure. A failed optional selection retains
the working artwork. A Deluxe draw failure pauses the case and prepares fresh
Arcade artwork; Arcade failures offer Retry artwork. See the
[shared presentation contract](../../architecture.md#appearance-changes) and the
[Arcade artwork guide](../../../src/games/point-and-click-adventure/art/README.md).

Follow the [shared verification policy](../../architecture.md#local-verification). Focused deterministic checks in `tests/unit/games/point-and-click-adventure/` protect navigation, cancellation, item conservation, deduction gates, skip equivalence, containment recovery, save validation, durable question exhaustion, unfinished branches, changed answers, retained introductions and storage failures. The catalog supplies one startup smoke; `tests/browser/games/adventure-focus.spec.ts` protects direct touch activation, return from item use to ordinary interaction, reading-panel focus, disabled deduction controls, replaced choices, journal text input, panel dismissal and inventory-local combination feedback.
