/**
 * Magic items the dnd5e SRD packs ship with a summon activity, and what each one places. Pure
 * data with no imports: the item enricher reads it to declare the activity and the summons
 * builder reads it to create the actors
 */

const BAG = (match: string, creatures: string[]): ISRDItemSummon => ({
  match,
  activityName: "Pull and Throw",
  placement: "primary",
  profiles: creatures.map((creature) => ({ creature })),
});

const ONE = (match: string, activityName: string, creature: string, count = "1"): ISRDItemSummon => ({
  match,
  activityName,
  placement: "primary",
  profiles: [{ creature, count }],
});

/** 2014 horns summon dice of berserkers, 2024 horns a fixed number of spirits; reusable after 7 days. */
const HORN = (metal: string, count2014: string, count2024: string): ISRDItemSummon => ({
  match: `Horn of Valhalla (${metal})`,
  activityName: "Summon Warriors",
  placement: "primary",
  reuseDays: 7,
  profiles: [{ creature: "Berserker", count: count2014, count2024 }],
});

/**
 * The Ravnica guild keyrunes: an action to set one down within 5 feet, where it becomes a creature
 * for a set time; it can't transform again until 36 hours after it reverts. The creatures from
 * outside the SRD (Ravnica's own stat blocks and the intellect devourer) get an empty profile to
 * point at the creature.
 */
const KEYRUNE = (guild: string, creature: string | null, hours: number): ISRDItemSummon => ({
  match: `${guild} Keyrune`,
  activityName: "Transform Keyrune",
  placement: "primary",
  activationType: "action",
  range: { value: 5, units: "ft" },
  duration: { value: `${hours}`, units: "hour" },
  reuseByHand: true,
  profiles: creature ? [{ creature }] : [],
  ...(creature ? {} : { blankProfile: true }),
});

/**
 * Items whose use places an SRD creature or object. `match` is a substring of the item's DDB
 * name and the first entry that matches wins (findSRDItemSummon), so an entry for a specific
 * variant must come before any entry whose match is a shorter part of the same name.
 */
export const SRD_ITEM_SUMMONS: ISRDItemSummon[] = [
  ONE("(Bronze Griffon)", "Become Griffon", "Griffon"),
  ONE("(Ebony Fly)", "Become Giant Fly", "Giant Fly"),
  ONE("(Golden Lions)", "Become Lion", "Lion"),
  {
    match: "(Ivory Goats)",
    activityName: "Become Goat",
    placement: "primary",
    // the Goat of Traveling uses Riding Horse statistics; Travail and Terror are Giant Goats
    profiles: [{ creature: "Riding Horse" }, { creature: "Giant Goat" }],
    aura: {
      name: "Goat of Terror",
      size: "30",
      affects: "enemy",
      events: ["tokenTurnStart"],
      save: { ability: ["wis"], dc: "15" },
      status: "Frightened",
      durationSeconds: 60,
      condition: "While riding the Goat of Terror; place the aura on the goat's token",
    },
  },
  ONE("(Marble Elephant)", "Become Elephant", "Elephant"),
  ONE("(Obsidian Steed)", "Become Nightmare", "Nightmare"),
  ONE("(Onyx Dog)", "Become Mastiff", "Mastiff"),
  ONE("(Serpentine Owl)", "Become Giant Owl", "Giant Owl"),
  ONE("(Silver Raven)", "Become Raven", "Raven"),
  // Glory of the Giants' prehistoric figurines: thrown to a point within 60 feet, then days before reuse
  ...[
    { gem: "Carnelian Triceratops", creature: "Triceratops", hours: 6, days: 10 },
    { gem: "Jasper Tyrannosaurus Rex", creature: "Tyrannosaurus Rex", hours: 1, days: 14 },
    { gem: "Kyanite Pteranodon", creature: "Pteranodon", hours: 8, days: 7 },
    { gem: "Pyrite Plesiosaurus", creature: "Plesiosaurus", hours: 12, days: 4 },
  ].map(({ gem, creature, hours, days }): ISRDItemSummon => ({
    ...ONE(`(${gem})`, `Become ${creature}`, creature),
    reuseDays: days,
    duration: { value: `${hours}`, units: "hour" },
    range: { value: 60, units: "ft" },
    ...(creature === "Plesiosaurus"
      ? { atWillCast: { spell: "Water Breathing", condition: "While you are riding the plesiosaurus" } }
      : {}),
    ...(creature === "Tyrannosaurus Rex"
      ? {
        activationType: "action" as const,
        activationCondition: "Whenever you command it (even to revert), roll a d20: on a 1 it turns hostile to you and your companions until it drops to 0 hit points",
      }
      : {}),
  })),
  {
    // The Crooked Moon Part One: the Legendary cane's Sin-Binder's Call, once per dusk; the rest of
    // the relic is item/CaneOfPhillipDruskenvald.ts, which extends the table's enricher
    match: "Cane of Phillip Druskenvald, +3",
    activityName: "Sin-Binder's Call",
    placement: "additional",
    activationType: "action",
    duration: { value: "10", units: "minute" },
    range: { value: 30, units: "ft" },
    profiles: [{ creature: "Hell Hound", count: "3" }, { creature: "Incubus" }, { creature: "Succubus" }],
  },
  // The Crooked Moon Part One: the Very Rare and Legendary lanterns' Summon Spirit (the rest of the
  // relic is item/LanternOfTheChainedReaper.ts, which extends the table's enricher)
  ...["Lantern of the Chained Reaper, +2", "Lantern of the Chained Reaper, +3"].map((match): ISRDItemSummon => ({
    match,
    activityName: "Summon Spirit",
    placement: "additional",
    activationType: "action",
    duration: { value: "1", units: "minute" },
    range: { value: 30, units: "ft" },
    profiles: [{ creature: "Ghost" }],
  })),
  {
    // Frontiers of Eberron: Quickstone; four figurines, one or several thrown at once, each idle for
    // 7 days after it reverts (restored by hand), and the worgs' byeshk traits are
    // item/FigurineOfWondrousPowerByeshkWorgPack.ts, which extends the table's enricher
    match: "Byeshk Worg Pack",
    activityName: "Throw Figurines",
    placement: "primary",
    activationType: "action",
    activationCondition: "Speak the command word and throw one or more figurines to points on the ground within 60 feet. Speak it again while touching a worg to revert it early; a figurine can't be used again until 7 days after it reverts",
    chargesPerCreature: { max: "4" },
    duration: { value: "1", units: "hour" },
    range: { value: 60, units: "ft" },
    profiles: [{ creature: "Worg", count: "@scaling" }],
  },
  BAG("Gray Bag of Tricks", ["Weasel", "Giant Rat", "Badger", "Boar", "Panther", "Giant Badger", "Dire Wolf", "Giant Elk"]),
  BAG("Rust Bag of Tricks", ["Rat", "Owl", "Mastiff", "Goat", "Giant Goat", "Giant Boar", "Lion", "Brown Bear"]),
  BAG("Tan Bag of Tricks", ["Jackal", "Ape", "Baboon", "Axe Beak", "Black Bear", "Giant Weasel", "Giant Hyena", "Tiger"]),
  HORN("Silver", "2d4 + 2", "2"),
  HORN("Brass", "3d4 + 3", "3"),
  HORN("Bronze", "4d4 + 4", "4"),
  HORN("Iron", "5d4 + 5", "5"),
  ONE("Elemental Gem (Blue Sapphire)", "Summon Elemental", "Air Elemental"),
  ONE("Elemental Gem (Emerald)", "Summon Elemental", "Water Elemental"),
  ONE("Elemental Gem (Red Corundum)", "Summon Elemental", "Fire Elemental"),
  ONE("Elemental Gem (Yellow Diamond)", "Summon Elemental", "Earth Elemental"),
  {
    match: "Elemental Gem",
    activityName: "Summon Elemental",
    placement: "primary",
    profiles: [{ creature: "Air Elemental" }, { creature: "Water Elemental" }, { creature: "Fire Elemental" }, { creature: "Earth Elemental" }],
  },
  ONE("Bowl of Commanding Water Elementals", "Summon Elemental", "Water Elemental"),
  ONE("Brazier of Commanding Fire Elementals", "Summon Elemental", "Fire Elemental"),
  ONE("Censer of Controlling Air Elementals", "Summon Elemental", "Air Elemental"),
  ONE("Stone of Controlling Earth Elementals", "Summon Elemental", "Earth Elemental"),
  ONE("Feather Token (Bird)", "Summon Roc", "Roc"),
  // Northlands Worldbook: a raven you see and hear through for an hour, gone beyond 1 mile
  {
    match: "Feather Token (Raven)",
    activityName: "Release Raven",
    placement: "primary",
    activationType: "action",
    duration: { value: "1", units: "hour", special: "Or until it is more than 1 mile from you" },
    profiles: [{ creature: "Raven" }],
  },
  { match: "Feather Token (Whip)", activityName: "Create Whip", placement: "additional", profiles: [{ object: "SRDObjectFloatingWhip" }] },
  ONE("Efreeti Bottle", "Release Efreeti", "Efreeti"),
  {
    // the broom animates beside you and stays until rendered inanimate or destroyed
    match: "Baba Yaga's Dancing Broom",
    activityName: "Animate",
    placement: "primary",
    activationType: "action",
    duration: { units: "spec", special: "Until you render it inanimate, or it drops to 0 Hit Points and shatters" },
    rangeSpecial: "An unoccupied space as close to you as possible",
    profiles: [{ creature: "Animated Broom" }],
    revert: {
      name: "Render Broom Inanimate",
      activationType: "bonus",
      condition: "Use the command word; it regains all its Hit Points if it reverts before dropping to 0",
    },
  },
  // "it can't be summoned again for 24 hours"
  { ...ONE("Ring of Djinni Summoning", "Summon Djinni", "Djinni"), reuseDays: 1 },
  {
    match: "Manual of Golems",
    activityName: "Create Golem",
    placement: "additional",
    activationType: "special",
    profiles: [{ creature: "Clay Golem" }, { creature: "Flesh Golem" }, { creature: "Iron Golem" }, { creature: "Stone Golem" }],
  },
  {
    match: "Hat of Vermin",
    activityName: "Summon Vermin",
    placement: "primary",
    // the creature tries to get away from you and is not under your control
    uncontrolled: true,
    duration: { value: "1", units: "hour" },
    profiles: [{ creature: "Bat" }, { creature: "Frog" }, { creature: "Rat" }],
  },
  {
    // the shrub awakens after 30 days in the pot, whose roots then break it; the official summon
    // spends nothing, so the broken pot is removed by hand (a cost would let one pot's use exhaust
    // a stack of them)
    match: "Pot of Awakening",
    // the official activity is unnamed, which dnd5e shows as "Summon"
    activityName: "Summon",
    placement: "primary",
    activationType: "day",
    activationValue: 30,
    free: true,
    selfRange: true,
    duration: { value: "", units: "inst" },
    profiles: [{ creature: "Awakened Shrub" }],
  },
  {
    // the bound nightmare appears at the start of your next turn within 20 feet and stays a day
    match: "Infernal Tack",
    activityName: "Call Nightmare",
    placement: "primary",
    activationType: "action",
    activationCondition: "Clash the spurs together or scrape them through blood; it appears at the start of your next turn",
    duration: { value: "1", units: "day" },
    range: { value: 20, units: "ft" },
    profiles: [{ creature: "Nightmare" }],
  },
  {
    // the feather becomes a diatryma (an axe beak) for up to 6 hours, then can't be used for 7 days
    match: "Feather of Diatryma Summoning",
    activityName: "Summon Diatryma",
    placement: "primary",
    reuseDays: 7,
    duration: { value: "6", units: "hour" },
    range: { value: 5, units: "ft" },
    profiles: [{ creature: "Axe Beak" }],
  },
  {
    // 3d4 + 3 minotaur-like warrior spirits with berserker statistics for an hour, within 60 feet;
    // they attack a user without proficiency with all simple weapons (by hand)
    match: "Horn of the Endless Maze",
    activityName: "Blow the Horn",
    placement: "primary",
    reuseDays: 7,
    duration: { value: "1", units: "hour" },
    range: { value: 60, units: "ft" },
    profiles: [{ creature: "Berserker", count: "3d4 + 3" }],
  },
  {
    // The Griffon's Saddlebag: Book Two; the rest of the bracers is item/BracersOfTheIronOctopus.ts,
    // which extends the table's enricher and makes the octopus a construct with +2 AC
    match: "Bracers of the Iron Octopus",
    activityName: "Become Giant Octopus",
    placement: "primary",
    activationType: "action",
    activationCondition: "Speak the command word: the bracers fall off and become a giant octopus under your control that acts on its own initiative; command it mentally within 60 feet. At 0 hit points it reverts and the bracers are destroyed",
    range: { value: 10, units: "ft" },
    duration: { units: "spec", special: "Until you speak the command word again, or it drops to 0 hit points" },
    profiles: [{ creature: "Giant Octopus" }],
    revert: {
      name: "Return to Bracer Form",
      activationType: "bonus",
      condition: "Speak the command word again: the bracers appear in a space the octopus occupied, and it regains all its hit points",
    },
  },
  {
    match: "Conspirator's Coat",
    activityName: "Scatter into Ravens",
    placement: "primary",
    activationType: "bonus",
    activationCondition: "You disappear, releasing up to three ravens under your control from your space; each can fly up to 40 feet as part of this bonus action without provoking opportunity attacks. At the start of your next turn they vanish and you reappear in one raven's space (your choice); if all are reduced to 0 hit points you reappear early in the last one's space, excess damage carrying over to you",
    charges: 1,
    selfRange: true,
    duration: { units: "spec", special: "Until the start of your next turn" },
    profiles: [{ creature: "Raven", count: "3" }],
  },
  {
    // The Griffon's Saddlebag: Book Two; the mask's other properties are item/MasksOfTheSacredBeasts.ts,
    // which extends the table's enricher and words the trigger
    match: "Masks of the Sacred Beasts (Jackal)",
    activityName: "Raise Mummy",
    placement: "additional",
    activationType: "special",
    duration: { units: "spec", special: "Until you dismiss it as a bonus action, it drops to 0 hit points, or you are no longer attuned to any mask of the sacred beast" },
    profiles: [{ creature: "Mummy" }],
  },
  {
    // The Griffon's Saddlebag: Book Two; the blink cast that calls it is item/MourningsteelGhostCandle.ts
    match: "Mourningsteel Ghost Candle",
    activityName: "Ghostly Stand-In",
    placement: "additional",
    activationType: "special",
    duration: { units: "spec", special: "Until you return from the Ethereal Plane, or it drops to 0 hit points" },
    profiles: [{ creature: "Will-o'-Wisp" }],
  },
  {
    // The Griffon's Saddlebag: Book Two; the ritual, its own use and the 20th-level ranger gate are
    // item/NimbusFirstStaffOfTheThunderbirds.ts, which extends the table's enricher
    match: "Nimbus, First Staff of the Thunderbirds",
    activityName: "Summon Roc",
    placement: "additional",
    activationType: "hour",
    activationValue: 8,
    duration: { units: "spec", special: "Until you dismiss it as an action, or it dies" },
    profiles: [{ creature: "Roc" }],
  },
  {
    // Fizban's Treasury of Dragons; the giant canary (no SRD creature) and the dragon form's yearly use
    // are item/GoldCanaryFigurineOfWondrousPower.ts, which extends the table's enricher
    match: "Gold Canary Figurine of Wondrous Power",
    activityName: "Gold Dragon Form",
    placement: "additional",
    activationType: "action",
    activationCondition: "While you are missing half or more of your hit points, throw the figurine to a point within 60 feet: an adult gold dragon (no legendary or lair actions) that obeys you; once a year, restore the use by hand",
    range: { value: 60, units: "ft" },
    duration: { value: "1", units: "hour" },
    // the shared SRD dragon: its legendary and lair actions go unused, as the condition says
    profiles: [{ creature: "Adult Gold Dragon" }],
  },
  {
    // The Wild Beyond the Witchlight; the iron form's other properties and its once-per-dawn use are
    // item/IggwilvsCauldron.ts, which extends the table's enricher (the gold form has no swarm)
    match: "Iggwilv's Cauldron",
    activityName: "Scream for Bats",
    placement: "additional",
    activationType: "action",
    activationCondition: "Scream into the empty cauldron: a swarm of bats flies out of it, acts right after you in initiative and obeys you; it disappears after 1 minute",
    rangeSpecial: "Out of the cauldron",
    duration: { value: "1", units: "minute" },
    profiles: [{ creature: "Swarm of Bats" }],
  },
  {
    // The Book of Many Things; the armor's use per dawn
    match: "Plate of Knight's Fellowship",
    activityName: "Summon Spirit",
    placement: "primary",
    activationType: "bonus",
    activationCondition: "While wearing the armor: a warrior spirit using the knight stat block in an unoccupied space within 30 feet, sharing your initiative and acting after you; with no command it Dodges",
    charges: 1,
    range: { value: 30, units: "ft" },
    duration: { value: "1", units: "minute", special: "Or until it drops to 0 hit points" },
    profiles: [{ creature: "Knight" }],
  },
  {
    // The Griffon's Saddlebag: Book Two; the heat tolerance and Sunlight Sensitivity immunity are text only
    match: "Dune Cowl",
    activityName: "Become Giant Scorpion",
    placement: "primary",
    activationType: "action",
    activationCondition: "Speak the command word and throw the hat on the ground: it becomes a giant scorpion under your control that acts on its own initiative; command it mentally within 60 feet. At 0 hit points it dies and reverts to its hat form",
    range: { value: 10, units: "ft" },
    duration: { value: "8", units: "hour", special: "" },
    reuseDays: 7,
    profiles: [{ creature: "Giant Scorpion" }],
    revert: {
      name: "Return to Hat Form",
      activationType: "bonus",
      condition: "Speak the command word again: dismiss the scorpion's token, and the hat appears in a space it occupied",
    },
  },
  {
    // The Griffon's Saddlebag: Book Two; item/FellRiderChariot.ts extends the table's enricher for the
    // nightmares' +1 AC and the Ethereal shift
    match: "Fell-Rider Chariot",
    activityName: "Summon the Nightmares",
    placement: "primary",
    activationType: "action",
    activationCondition: "Standing in the chariot, crack the flaming reins downward: two armored nightmares appear hitched to its front, friendly to you; they fight only to protect themselves and can't be ridden or unhitched. A nightmare that drops to 0 hit points can't be summoned again until 1d4 + 1 days have passed (the second returns with the first). With a good alignment, a 20 percent chance each turn you move the chariot that they ignore your command",
    range: { value: 5, units: "ft" },
    duration: { value: "", units: "spec", special: "Until they drop to 0 hit points or are dismissed" },
    profiles: [{ creature: "Nightmare", count: "2" }],
    revert: {
      name: "Dismiss the Nightmares",
      activationType: "action",
      condition: "Only while standing on the chariot: dismiss the nightmares' tokens. Dismissed for 24 hours, they regain all lost hit points",
    },
  },
  {
    // The Griffon's Saddlebag: Book Two; item/FoxfireCharm.ts extends the table's enricher to make the
    // fox an elemental
    match: "Foxfire Charm",
    activityName: "Kindle the Fox",
    placement: "primary",
    activationCondition: "Place the charm in a sufficiently hot fire (a campfire, forge or oven filling up to a 10-foot cube): a harmless fire elemental fox with cat statistics appears within 5 feet of the fire. It is an elemental, immune to fire and poison damage, understands Common and Ignan but can't speak, has Advantage on checks to find fuel, sheds bright light in a 10-foot radius and dim light for an additional 10 feet, and can't move more than 100 feet from the fire, which it keeps fed",
    rangeSpecial: "An unoccupied space within 5 feet of the fire",
    duration: { units: "spec", special: "Until it drops to 0 hit points, touches fire, or its fire goes out" },
    free: true,
    profiles: [{ creature: "Cat" }],
  },
  {
    // The Griffon's Saddlebag: Book Two; item/HeartlessCagePendant.ts extends the table's enricher
    // for the reaction that spends the charges
    match: "Heartless Cage Pendant",
    activityName: "Release the Skeletons",
    placement: "primary",
    activationCondition: "When you expend the pendant's last charge, the ribcage shatters and its ruby summons 12 skeletons friendly to you and your companions in unoccupied spaces you can see within 60 feet; they act on their own initiative as a group and obey your verbal commands (no action required), otherwise only defending themselves. Each disappears at 0 hit points or after 24 hours. The pendant and ruby then crumble to ashes: delete the pendant",
    free: true,
    range: { value: 60, units: "ft" },
    duration: { value: "24", units: "hour", special: "" },
    profiles: [{ creature: "Skeleton", count: "12" }],
  },
  {
    // The Griffon's Saddlebag: Book Two copy only; item/HornOfTheWildHunt.ts gates the entry on the
    // book, as another book's horn of the same name casts conjure animals and conjure fey
    match: "Horn of the Wild Hunt",
    activityName: "Summon War Elk",
    placement: "primary",
    activationType: "action",
    activationCondition: "Blow the horn: a war elk appears as if you had cast find steed. It is a giant elk that is Large, has AC 14 (hide barding) and 37 hit points, and disappears if your attunement to the horn ends",
    charges: 1,
    range: { value: 30, units: "ft" },
    duration: { value: "", units: "spec", special: "Until it drops to 0 hit points, you dismiss it, or your attunement to the horn ends" },
    profiles: [{ creature: "Giant Elk" }],
  },
  // The Griffon's Saddlebag: Book Two, every bow record by exact name ("Webgrip " would also reach the
  // Webgrip Rucksack); item/WebgripBow.ts extends the table's enricher for the web shot and the
  // summon's own daily use
  ...["Bow", "Hand Crossbow", "Heavy Crossbow", "Light Crossbow", "Longbow", "Shortbow"].map((bow): ISRDItemSummon => ({
    match: `Webgrip ${bow}`,
    activityName: "Summon Spiders",
    placement: "additional",
    activationType: "action",
    range: { value: 10, units: "ft" },
    duration: { value: "1", units: "hour", special: "" },
    profiles: [{ creature: "Swarm of Insects (Spiders)", count: "2" }, { creature: "Giant Spider" }],
  })),
  {
    // The Griffon's Saddlebag: Book Two; item/WyrmlingWristlet.ts extends the table's enricher for the
    // beads, one spent per wyrmling
    match: "Wyrmling Wristlet",
    activityName: "Throw a Bead",
    placement: "primary",
    activationType: "action",
    activationCondition: "Detach a bead and throw it into an unoccupied space you can see: it cracks open and summons a wyrmling of its color (the GM decides, or roll 1d10: black, blue, brass, bronze, copper, gold, green, red, silver, white). It shares your initiative count, taking its turn immediately after yours, is friendly to you and your companions until you threaten or harm it, and obeys your verbal commands (no action required); otherwise it only defends itself. It disappears when you summon another wyrmling: dismiss the previous one by hand",
    charges: 1,
    range: { value: 30, units: "ft" },
    duration: { value: "1", units: "hour", special: "Or until it drops to 0 hit points, or you summon another wyrmling" },
    profiles: ["Black", "Blue", "Brass", "Bronze", "Copper", "Gold", "Green", "Red", "Silver", "White"].map((color) => ({ creature: `${color} Dragon Wyrmling` })),
  },
  {
    // The Griffon's Saddlebag: Book One; item/Eaglereign.ts extends the table's enricher for the
    // familiar cast
    match: "Eaglereign",
    activityName: "Summon Giant Eagle",
    placement: "primary",
    activationType: "hour",
    activationCondition: "Focus on the glove: a giant eagle appears in an unoccupied space you can see. It is an ally that shares your Initiative count, taking its turn immediately after yours, and obeys your verbal commands (no action required), otherwise taking the Dodge action and avoiding danger. It carries 480 pounds and flies 8 miles per hour, resting 1 hour for every 3 it flies and flying no more than 9 hours each time it is summoned",
    range: { value: 30, units: "ft" },
    duration: { value: "12", units: "hour", special: "Or until it drops to 0 Hit Points or you dismiss it (no action required)" },
    reuseDays: 2,
    profiles: [{ creature: "Giant Eagle" }],
  },
  // The Griffon's Saddlebag: Book One; item/EyeOfDendallen.ts extends the table's enricher (an Undead
  // spider with 5 Hit Points, and the curse)
  {
    match: "Eye of Dendallen",
    activityName: "Dendallen Familiar",
    placement: "additional",
    activationType: "action",
    activationCondition: "Command the eye to crawl out of your socket: you control it as a familiar from find familiar. At 0 Hit Points, or dismissed, it returns to your socket; at 0 Hit Points it turns black, and its properties can't be used until the next dusk",
    range: { value: 5, units: "ft" },
    profiles: [{ creature: "Spider" }],
  },
  {
    // The Griffon's Saddlebag: Book One; item/FesterwoodVizard.ts extends the table's enricher with
    // the Bonus Action command
    match: "Festerwood Vizard",
    activityName: "Release the Swarm",
    placement: "primary",
    activationType: "action",
    activationCondition: "Beetles fly out of the mask's mouth: the swarm takes no turns of its own, moving and making one attack as part of this action and when you command it. It uses the Fly Speed variant: a 2024 swarm needs its Fly Speed set by hand",
    charges: 1,
    range: { value: 5, units: "ft" },
    duration: { value: "", units: "spec", special: "Until it drops to 0 Hit Points, or goes 10 minutes without attacking a creature" },
    profiles: [{ creature: "Swarm of Insects (Wasps)" }],
  },
  {
    // The Griffon's Saddlebag: Book One; item/OmenbringersMantle.ts extends the table's enricher with
    // the necrotic resistance
    match: "Omenbringer's Mantle",
    activityName: "Raven Familiar",
    placement: "additional",
    activationType: "action",
    activationCondition: "Cast find familiar from the mantle as a Magic action: the familiar is a Raven. If it drops to 0 Hit Points it can't be summoned again until the next dusk",
    range: { value: 10, units: "ft" },
    duration: { value: "", units: "spec", special: "As long as you stay attuned to the mantle, or until it drops to 0 Hit Points" },
    profiles: [{ creature: "Raven" }],
  },
  { match: "Pipes of the Sewers", activityName: "Call Swarm of Rats", placement: "additional", activationType: "bonus", profiles: [{ creature: "Swarm of Rats" }] },
  // the creature result of the effects table; item/WandOfWonder.ts extends the table's enricher and
  // builds this summon among its other results, which cost nothing once Use Wand spent the charge
  {
    match: "Wand of Wonder",
    activityName: "Creature Appears",
    placement: "additional",
    uncontrolled: true,
    range: { value: 120, units: "ft" },
    profiles: [{ creature: "Rhinoceros" }, { creature: "Elephant" }, { creature: "Rat" }],
  },
  // find steed cast from the wand always calls a pegasus, which the spell's own mounts do not include
  {
    match: "Wand of the Alicorn",
    activityName: "Find Steed (Pegasus)",
    placement: "additional",
    activationType: "action",
    range: { value: 30, units: "ft" },
    profiles: [{ creature: "Pegasus" }],
  },
  { match: "Staff of the Python", activityName: "Transform into Snake", placement: "additional", profiles: [{ creature: "Giant Constrictor Snake" }] },
  // Quests from the Infinite Staircase: the rest of the staff is item/StaffOfRuling.ts, which extends the table's enricher
  { match: "Staff of Ruling", activityName: "Staff to Snake", placement: "additional", range: { value: 10, units: "ft" }, profiles: [{ creature: "Giant Poisonous Snake" }] },
  {
    match: "Carpet of Flying",
    activityName: "Activate Carpet",
    placement: "primary",
    profiles: [{ object: "SRDObjectCarpetOfFlying3x5" }, { object: "SRDObjectCarpetOfFlying4x6" }, { object: "SRDObjectCarpetOfFlying5x7" }, { object: "SRDObjectCarpetOfFlying6x9" }],
  },
  KEYRUNE("Azorius", "Giant Eagle", 1),
  KEYRUNE("Boros", "Veteran", 8),
  KEYRUNE("Dimir", null, 24),
  KEYRUNE("Golgari", "Giant Scorpion", 6),
  // a ceratok, with rhinoceros statistics
  KEYRUNE("Gruul", "Rhinoceros", 1),
  KEYRUNE("Izzet", null, 3),
  KEYRUNE("Orzhov", null, 2),
  KEYRUNE("Rakdos", null, 1),
  KEYRUNE("Selesnya", "Dire Wolf", 8),
  KEYRUNE("Simic", null, 5),
  {
    // Galder's Bubble Pipe: 3 of its charges for a steam mephit that lasts 1 minute (it also
    // vanishes if it ends a turn more than 60 feet from the pipe); the casts are DDB's item spells
    match: "Galder's Bubble Pipe",
    activityName: "Summon Steam Mephit",
    placement: "primary",
    activationType: "action",
    charges: 3,
    duration: { value: "1", units: "minute" },
    profiles: [{ creature: "Steam Mephit" }],
  },
  { match: "Folding Boat", activityName: "Unfold Boat", placement: "primary", profiles: [{ object: "SRDObjectRowboat" }, { object: "SRDObjectKeelboat" }] },
  { match: "Deck of Illusions", activityName: "Draw Card", placement: "primary", profiles: [{ object: "SRDObjectIllusoryCreature" }] },
  { match: "Iron Flask", activityName: "Release Creature", placement: "additional", profiles: [], blankProfile: true },
  {
    // The Magus Class: one Dust Mephit per charge spent, up to the level of the spell cast through the vial
    match: "Restless Cremains",
    activityName: "Summon Dust Mephits",
    placement: "primary",
    profiles: [{ creature: "Dust Mephit", count: "@scaling" }],
    chargesPerCreature: { max: "9" },
    activationCondition: "You cast a spell using the vial as a Spellcasting Focus; spend charges up to the spell's level",
    duration: { value: "10", units: "minute" },
  },
  // the 2024 records name the sword ("Dancing Greatsword"); the root keeps the "Dancing Sword" name
  ...["Sword", "Greatsword", "Longsword", "Rapier", "Scimitar", "Shortsword"].map((sword): ISRDItemSummon => ({
    match: `Dancing ${sword}`,
    activityName: "Activate Sword",
    placement: "additional",
    activationType: "bonus",
    // the sword flies up to 30 feet; the activity would otherwise take the weapon's reach
    range: { value: 30, units: "ft" },
    duration: { units: "spec", special: "Until the sword has made four attacks while hovering" },
    profiles: [{ object: "SRDObjectDancingSword" }],
  })),
  {
    // D&D: World of Warcraft: a Large panther with a Fly Speed of 30 feet (by hand) for up to 12 hours,
    // ridden as a mount; it can't be used again until 2 days have passed
    ...ONE("(Jeweled Panther)", "Become Panther", "Panther"),
    reuseDays: 2,
    duration: { value: "12", units: "hour" },
    range: { value: 60, units: "ft" },
  },
  // One-Shot Wonders: Holiday Adventure Pack: the staff animates as an animated broom to protect its
  // fallen wielder; item/SwansongStaff.ts extends the table's enricher for its trigger and daily use
  {
    match: "Swansong Staff",
    activityName: "Animate to Protect",
    placement: "additional",
    activationType: "special",
    duration: { units: "spec", special: "Until it drops to 0 Hit Points or you regain consciousness" },
    profiles: [{ creature: "Animated Broom" }],
  },
  // The Griffon's Saddlebag: Book Two: the mantle's find steed always calls a giant toad, which the
  // spell's own mounts do not include; item/SirVarionsMantle.ts extends the table's enricher
  { match: "Sir Varion's Mantle", activityName: "Find Steed (Giant Toad)", placement: "additional", activationType: "minute", activationValue: 10, profiles: [{ creature: "Giant Toad" }] },
  // The Griffon's Saddlebag: Book Two: a swarm for each creature that sets off the oasis's alarm;
  // item/SreamsStopperedOasis.ts extends the table's enricher
  { match: "Sream's Stoppered Oasis", activityName: "Oasis Guardians", placement: "additional", activationType: "special", profiles: [{ creature: "Swarm of Poisonous Snakes" }] },
  // Grim Hollow Campaign Guide: left planted for 1 minute, the sprout becomes a roper hostile to you;
  // item/PharazorthokSprout.ts extends the table's enricher
  { match: "Pharazorthok Sprout", activityName: "Growth Surge", placement: "additional", activationType: "special", uncontrolled: true, profiles: [{ creature: "Roper" }] },
  // Obojima: Tales from the Tall Grass: shaken and pointed, the potion shoots out and becomes a
  // poisonous snake (a venomous snake in 2024) within 10 feet, which the text never puts under your control
  {
    match: "Carbonated Snake",
    activityName: "Shake and Point",
    placement: "primary",
    activationType: "action",
    uncontrolled: true,
    range: { value: 10, units: "ft" },
    profiles: [{ creature: "Poisonous Snake" }],
  },
  // Obojima: Tales from the Tall Grass: thrown, the bottle shatters into a soda slime, the book's own
  // stat block, acting of its own volition
  {
    match: "Bottled Slime",
    activityName: "Throw",
    placement: "primary",
    activationType: "action",
    activationCondition: "Throw the potion to an unoccupied space: the soda slime acts of its own volition, not under your control",
    uncontrolled: true,
    range: { value: 30, units: "ft" },
    duration: { value: "", units: "spec", special: "Until it is destroyed" },
    profiles: [{ creature: "Soda Slime" }],
  },
  // Obojima: Tales from the Tall Grass: poured out, the potion becomes 10 corrupted muks (the book's
  // own stat block) under your control until destroyed
  {
    match: "Corruption Cocktail",
    activityName: "Pour Out",
    placement: "primary",
    activationType: "action",
    activationCondition: "Pour the potion out: 10 corrupted muks appear, under your control until destroyed",
    rangeSpecial: "Where you pour the potion",
    duration: { value: "", units: "spec", special: "Until destroyed" },
    profiles: [{ creature: "Corrupted Muk", count: "10" }],
  },
  // Obojima: Tales from the Tall Grass: thrown instead of drunk, Umi's Powerful Undertow breaks into three
  // water elementals under your control (the drink is item/UmisPowerfulUndertow.ts, which extends the
  // table's enricher)
  {
    match: "Powerful Undertow",
    activityName: "Throw",
    placement: "additional",
    activationType: "action",
    activationCondition: "Throw the potion into an unoccupied space instead of drinking it: three water elementals appear in the nearest unoccupied spaces, under your control until destroyed",
    range: { value: 30, units: "ft" },
    duration: { value: "", units: "spec", special: "Until destroyed" },
    profiles: [{ creature: "Water Elemental", count: "3" }],
  },
  // The Griffon's Saddlebag: Book One: the grown spire tree's dryad guards its door, loyal to you, and once
  // per dawn an attacked tree creates a treant to defend it; neither is under your control
  {
    match: "Spire Seed",
    activityName: "Spire Guardians",
    placement: "primary",
    activationType: "special",
    activationCondition: "Once the tree is grown. Dryad: guards the tree's door and accepts the seed's stem as proof of ownership. Treant: appears at the tree's base when the tree is attacked, once per dawn (spend the item's use by hand), and disappears at dawn or at 0 Hit Points",
    // the Dryad is not limited, so the summon spends nothing and the Treant's dawn use is by hand
    free: true,
    duration: { value: "", units: "spec", special: "Dryad: while the tree stands. Treant: until the next dawn or until it drops to 0 Hit Points", override: true },
    uncontrolled: true,
    profiles: [{ creature: "Dryad" }, { creature: "Treant" }],
  },
  // Northlands Worldbook: a friendly frost giant set on a target of your choice, once per dawn;
  // item/TitancallDagger.ts extends the table's enricher
  {
    match: "Titancall Dagger",
    activityName: "Summon Frost Giant",
    placement: "additional",
    activationType: "bonus",
    activationCondition: "You hit a creature with this Dagger: specify a target for the giant's ire. It is Friendly to you and your allies and convinced the target has wronged it",
    range: { value: 120, units: "ft" },
    duration: { value: "1", units: "hour", special: "Or until it drops to 0 Hit Points" },
    profiles: [{ creature: "Frost Giant" }],
  },
  // The Griffon's Saddlebag: Book Two: the wielder's own shadow, detached; item/Urnblade.ts extends
  // the table's enricher
  {
    match: "Urnblade",
    activityName: "Shadow Ally",
    placement: "additional",
    activationType: "action",
    range: { value: 10, units: "ft" },
    duration: { units: "spec", special: "Until it drops to 0 hit points, is farther than 120 feet from you, or you dismiss it as an action" },
    profiles: [{ creature: "Shadow" }],
  },
  // Humblewood Campaign Setting: a minute's ritual from the tome, once a week; item/NecronomiconExCorvis.ts
  // extends the table's enricher and spends the item's use
  {
    match: "Necronomicon Ex Corvis",
    activityName: "Grasp of Shadows",
    placement: "additional",
    activationType: "minute",
    activationCondition: "Recite the book's ritual: the shadows are loyal to you and carry out your instructions; once per week, restored by hand",
    profiles: [{ creature: "Shadow", count: "1d4 + 2" }],
  },
  // Obojima: Tales from the Tall Grass: poured out, the potion becomes a cat that serves as a familiar
  {
    match: "Liquid Cat",
    activityName: "Pour",
    placement: "primary",
    activationType: "bonus",
    activationCondition: "The cat serves you as a familiar, as if from the Find Familiar spell",
    range: { value: 5, units: "ft" },
    duration: { value: "24", units: "hour", special: "Or until it drops to 0 Hit Points" },
    profiles: [{ creature: "Cat" }],
  },
];

/** The summon an item's DDB name maps to, if any: the first table entry its name contains. */
export function findSRDItemSummon(name: string | null | undefined): ISRDItemSummon | null {
  if (!name) return null;
  return SRD_ITEM_SUMMONS.find((entry) => name.includes(entry.match)) ?? null;
}

/**
 * Creatures DDB publishes once for both rulesets. They parse to a single actor, so they take a
 * single key: a key per ruleset would give two keys fighting over one compendium document.
 */
const SINGLE_PRINTING = ["Giant Fly", "Soda Slime", "Corrupted Muk"];

/** The key a summoned SRD creature is stored under, shared by every spell and item that calls it. */
export function srdCreatureKey(name: string, is2014: boolean): string {
  const rules = SINGLE_PRINTING.includes(name) ? "" : (is2014 ? "2014" : "2024");
  return `SRDCreature${name.replaceAll(" ", "")}${rules}`;
}

/**
 * Keys these creatures were stored under before they moved to the shared `SRDCreature` keys. The
 * summons compendium ids an actor by name and ruleset, so a world that munched under an old key
 * already holds the document the new key wants; with "update existing" off it is never rewritten
 * and keeps its old key. The summons manager reads this to re-key such a document and to resolve
 * a profile against it meanwhile.
 */
const LEGACY_SUMMON_KEYS: Record<string, string[]> = {
  SRDCreatureWarhorse2014: ["FindSteedWarhorse2014"],
  SRDCreaturePony2014: ["FindSteedPony2014"],
  SRDCreatureCamel2014: ["FindSteedCamel2014"],
  SRDCreatureElk2014: ["FindSteedElk2014"],
  SRDCreatureMastiff2014: ["FindSteedMastiff2014"],
  SRDCreatureGiantCentipede2014: ["GiantInsectGiantCentipede2014"],
  SRDCreatureGiantSpider2014: ["GiantInsectGiantSpider2014"],
  SRDCreatureGiantWasp2014: ["GiantInsectGiantWasp2014"],
  SRDCreatureGiantScorpion2014: ["GiantInsectGiantScorpion2014"],
  SRDCreatureGiantFly: ["SRDCreatureGiantFly2014", "SRDCreatureGiantFly2024"],
};

/** Older keys the same summoned actor may still be stored under; empty for most keys. */
export function legacySummonKeys(key: string): string[] {
  return LEGACY_SUMMON_KEYS[key] ?? [];
}
