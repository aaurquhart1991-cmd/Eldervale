# Eldervale v0.5

## Render deployment
Upload the extracted files to a GitHub repository, then create a Render Blueprint from that repository. Review the paid web service and database plans before confirming. Use one web instance only: world state is held in memory and saved as a PostgreSQL JSON snapshot every five seconds. Health endpoint: /healthz. Existing local world.json is used as initial data if no database snapshot exists; keep it private and migrate through a secure server-side process, never commit it.

## Local
Node 22+, npm install, npm start. Open http://localhost:3000. Without DATABASE_URL, saves use world.json.

## Changes
Five new basic skills, higher equipment tiers, resource depletion, reconnect attempts, database snapshots and graceful shutdown. A crash can lose recent progress. This is a prototype; not production hardened. Browser, database and multiplayer integration not tested.

## World expansion

Open the Atlas to find the seven named regions. You can walk between them or use a region’s waystone to travel. The surface spans 4,096 × 4,096 world units.

- Woodcutting unlocks common trees at level 1, oak at 15, willow at 30, maple at 45, yew at 60, and magic trees at 75. Groves yield species-specific logs.
- The shop sells Bronze, Iron, Steel, Mithril, Adamant, and Rune gear. The Cinder drake drops Dragon pieces. The Cinder drake, Hollow warden, and Starfall keeper can drop Dawnforged, Hollowglass, and Starwoven pieces respectively.
- At Elder’s Cross, the Grand Exchange accepts player listings priced per item. Players can buy one item or a whole stack, and cancel their own unsold listings. Sale proceeds go to the seller’s bank.
- For direct sales, stand within three units of another player and open **Social → Trade nearby**. The recipient reviews the quantity and total coin price before accepting. Offers expire after 30 seconds.
- The Shortbow trains Ranged at up to nine units. The Oak staff trains Magic at up to eleven. Both fire visible projectiles. Swords use the selected melee skill and require close range.

## Spellbook and gear

Open **Fight → Spellbook** to select a spell, then equip a staff or wand and attack. The selected spell shows its Magic requirement and what each cast consumes. Elemental staves supply only their matching Air, Water, Earth, or Fire rune. Buy rune packs in **Shop → Runes**, gather them from combat drops, or craft them at the Runecrafting altar.

The shop separates melee weapons, ranged gear, and magic robes. Weapons and specialized armor require their corresponding combat skill. Thorn Snare roots a wilderness opponent, Fog Brand slows them, and Heart Echo restores some of the caster’s health. Roots and slows share a short protection window.

## Skills, Runecrafting, and Sailing

The Skills panel tracks 24 skills. The existing Runecrafting XP remains valid.

1. Mine **Rune essence** from the blue crystal veins in the eastern quarry.
2. Select **Shape blank runes** at the Runecrafting altar.
3. Buy a matching talisman under **Shop → Talismans**. Return to the altar and attune the blanks. One blank becomes one rune, and the talisman stays in your inventory. Each rune has a Runecrafting level requirement.

Start hands-off training voyages at **Elder’s Landing**, south of town. The Atlas lists all four docks. Sail to Willowmere Quay at level 1, Cinder Anchorage at level 6, and Starfall Pier at level 15. The voyage awards Sailing XP on arrival.

## Town interiors and quests

Open **Atlas → Town buildings** to walk to and enter a building at Elder’s Cross. Leave through the marked interior door.

- **Wren & Wick Provisions** has a shopkeeper who sells equipment, runes, and talismans.
- **Cinderbeam Forge**, **The Kettle & Ash**, **Copperhand Workshop**, and **Willowglass Apothecary** have material-based training stations with level requirements.
- **Gatewatch Drill Hall** has a practice dummy for combat skills below level 10. Normal casting costs apply.
- **The Lantern Archive** has town lore and a field journal that leads into the crypt.

Speak to a quest giver to start one of five new Eldervale quests. The Quest panel tracks prerequisites, objectives, and completion. Skills share the level 1–99 XP curve and use Eldervale’s training rules.

## World map and camera

Tap **Map** or the minimap to open the full-screen world map. Drag to pan, pinch or use the zoom controls, search the location list, or use **My location** to center on your character. **Atlas** still lists waystone destinations and town buildings.

The world uses an orthographic camera, original pixel textures, and shared road geometry across the scene and both maps. On portrait phones, chat and the current panel start collapsed so the world fills the screen.

## Skill animations and fishing methods

Skill actions show tools, poses, and effects to nearby players. Weapon families have their own attacks, including dagger thrusts, axe swings, crossbow shots, and wand casts.

To change fishing tools, open **Skills → Fishing**, or hold/right-click a fishing spot and choose **Fishing methods**. Rod fishing and net fishing are available from level 1. Spearfishing unlocks at level 20. Fishing spots supply the tools for these methods.

## Combined deployment
Three.js addons are served locally at /three/addons/. The free Render blueprint does not provision PostgreSQL; configure DATABASE_URL separately for durable player saves. Direct dependencies are pinned. Run npm install and npm run check before deployment. Original source assets remain intact; a rigged character replacement is not included.
