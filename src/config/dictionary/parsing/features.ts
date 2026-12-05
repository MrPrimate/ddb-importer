export const LEVEL_SCALE = {
  LEVEL_SCALE_EXCLUSIONS: [
    "Fire Rune",
    "Cloud Rune",
    "Stone Rune",
    "Frost Rune",
    "Hill Rune",
    "Storm Rune",
    "Drake Companion: Summon",
    "Drake Companion: Command",
    "Drake Companion",
    "Launch",
    "Grapple",
    "Shove",
    "Spellfire Burst",
    "Spellfire Burst: Radiant Fire (Fire)",
    "Spellfire Burst: Radiant Fire (Radiant)",
    "Spellfire Burst: Bolstering Flames",
    "Channel Divinity: Arcane Abjuration",
    "Fisticuffs",
    "Compression Lock",
    "Groundwork",
    // Blade Breaker actions whose dice the parent's maneuvers/stances-known count scale replaced
    "Iron Punisher",
    "Iron Tempest (4 points)",
    "Refusal to Bleed (1 point)",
    "Unstoppable Missile: Extra Damage (1 point)",
  ],

  LEVEL_SCALE_INFUSIONS: [
    "Unarmed Strike",
    "Arms of the Astral Self (WIS)",
    "Arms of the Astral Self (DEX)",
    "Arms of the Astral Self (DEX/STR)",
    "Arms of the Astral Self",
    "Body of the Astral Self",
    "Starry Form: Archer",
    "Sneak Attack",
  ],

  NATURAL_WEAPONS: [
    "Bite",
    "Claw",
    "Claws",
    "Cat's Claws",
    "Fangs",
    "Gore",
    "Sting",
    "Talon",
    "Talons",
    "Trunk",
  ],

  SPECIAL_ADVANCEMENTS: {},

  UTILITY_FEATURES: [
    "Channel Divinity:",
    "Maneuver:",
  ],
};

export const PARSING_FEATURES = {
  // Phrases that mark a DDB character-sheet instruction block, removed from every
  // feature description. Keep these specific: "select this option" and "drop down"
  // also appear in real rules text (Armed Combat Lessons, Dark Bargain, Evocation Lessons).
  DDB_SHEET_NOTE_MARKERS: [
    "Deselect",
    "Character Builder",
    "updated the character sheet",
  ],
  LEGACY_SKIPPED_FEATURES: [
    "Hit Points",
    "Languages",
    "Speed",
    "Skills",
    "Feat",
    "Creature Type",
    "Age",
    "Alignment",
    "Blood Hunter Order",
    "Hybrid Transformation Features",
  ],
  SKIPPED_FEATURES_2014: [
    "Primal Knowledge",
  ],
  TASHA_VERSATILE: [
    "Martial Versatility",
    "Bardic Versatility",
    "Cantrip Versatility",
    "Sorcerous Versatility",
    "Eldritch Versatility",
  ],
  SKIPPED_FEATURES: [
    "Equipment",
    "Darkvision",
    "Core Barbarian Traits",
    "Core Bard Traits",
    "Core Cleric Traits",
    "Core Druid Traits",
    "Core Fighter Traits",
    "Core Monk Traits",
    "Core Paladin Traits",
    "Core Ranger Traits",
    "Core Rogue Traits",
    "Core Sorcerer Traits",
    "Core Warlock Traits",
    "Core Wizard Traits",
    "Core Monster Hunter Traits",
    "Core Artificer Traits",
    "Core Pugilist Traits",
    "Core Gunslinger Traits",
    "Core Kindred Traits",
    "Monster Hunter Subclass: Hunting Guild",
    // "Maneuver Options",
    // "Lay On Hands", // 2024
    // "Lay on Hands", // 2014
    "Epic Boon: Choose an Epic Boon feat",
    "Epic Boon",
    "Maneuver: Trip Attack (Dex.)",
    "Maneuver: Disarming Attack (Dex.)",
    "Maneuver: Parry (Dex.)",
    "Maneuver: Menacing Attack (Dex.)",
    "Elven Lineage Spells",
    "Gnomish Lineage Spells",
    "Fiendish Legacy Spells",
    "Azeroth Elven Lineage Spells",
    "Roguish Archetype",
    "The Crooked Moon: Dark Bargain",
    "Fighting Style feat",
    "Werewolf Instincts",
  ],
  SKIPPED_FEATURES_STARTS_WITH: [
    "Metamagic Options:",
    "Weapon Mastery -",
    "Size",
    "Proficiencies",
    // "Skills",
    "Advanced Enchantments:",
    "Arcane Prototype:",
  ],
  SKIPPED_FEATURES_ENDS_WITH: [
    "Subclass",
    // " Weapon Mastery",
  ],
  SKIPPED_FEATURES_INCLUDES: [
    "Ability Score",
  ],
  // if there are duplicate name entries in your feature use this, due to multiple features in builder
  // and sheet with different descriptions.
  // you may also wish to exclude features that have the leveled information repeated
  FORCE_DUPLICATE_FEATURE: [
    "Blessed Strikes",
    "Wrath of the Sea",
    "Elemental Attunement",
    "Living Legend",
    "Elder Champion",
    "Defensive Tactics",
    "Innate Sorcery",
    "Magical Secrets",
    "Infernal Majesty",
    "Starry Form",
    "Rage",
    "Mantle of Majesty",
    "Unarmored Movement",
    "Brand of Castigation",
    "Noble Scion",
    "Frozen Haunt",
    "Circle Forms",
    "Crown of Spellfire",
    "Bladesong",
    "Brutal Critical",
    "Kensei Weapon",
    "Umbral Form",
    "Form of Dread",
    "Gifts of the Beast",
    "Gangrel Bane",
    "Gifts of Survival",
    "Corporeal Mastery",
    "Protean Rewards",
    "Adaptive Wild Shape",
    "Critical Shot",
    "Travel along the Tree",
  ],
  FORCE_DUPLICATE_OVERWRITE: [
    "Cosmic Omen",
    "Trance of Order",
    "Divine Foreknowledge",
    "Vestige Companion",
    // DDB ships a sheet-hidden copy and a builder-hidden copy carrying the Activate option
    "Vermin Protectors",
  ],
  FORCE_FEATURE_CLASS_MATCH: [
    "Psionic Power",
  ],
  // Container features DDB ships on the character (klass.classFeatures) but leaves out of
  // klass.definition.classFeatures, so deriveFeatures never yields them. Keyed by class name
  // so a shared feature name (Fighter also has "Maneuvers") is not force-included everywhere.
  FORCE_DERIVED_FEATURES: {
    "Gunslinger": [
      "Maneuvers",
    ],
    // AU 2024 Arcane Archer: the options container is in klass.classFeatures but in neither
    // definition list, and it owns the Banishing Shot... choices
    "Fighter": [
      "Arcane Shot Options",
    ],
  } as Record<string, string[]>,
  IGNORED_PARENT_CHOICE_FEATURES: [
    "Dark Bargain",
  ],
};


export const PARSING_CHOICE_FEATURES = {
  KEEP_CHOICE_FEATURE: [
    "Aspect of the Wilds",
    "Blessed Strikes",
    "Circle of the Land Spells",
    "Defensive Tactics",
    "Divine Order",
    "Elemental Fury",
    "Genie's Vessel",
    "Hunter's Prey",
    // "Mantle of Majesty",
    "Power of the Wilds",
    "Primal Order",
    "The Third Eye",
    // "Unbreakable Majesty",
    "Aspect of the Beast",
    "Totem Spirit",
    "Totemic Attunement",
    "Arcane Shot Options",
    "Dark Bargain",
    "Elemental Affinity",
    "Dragon Ancestor",
    "Pact Boon",
    "Fighting Style",
    "Additional Fighting Style",
    // "Draconic Ancestry",
  ],
  KEEP_CHOICE_FEATURE_NAME: [
    "Defensive Tactics",
    "Druidic Warrior",
    "Hunter's Prey",
    // "Mantle of Majesty",
    // "Primal Companion",
    "The Third Eye",
    // "Unbreakable Majesty",
    "Full of Stars",
    "Dragon Ancestor",
    // "Draconic Ancestry",
    "Elegant Courtier",
    "Draconic Disciple",
    // the option child must stay a companion feature by name (companions.ts)
    "Vestige Companion",
  ],
  KEEP_CHOICE_FEATURE_NAME_STARTSWITH: [
    "Boon of ",
  ],
  // A lone DDB option that is really part of its feature (a renamed form or sub-benefit) merges
  // into the parent, which keeps its own name, on character imports and munches alike. DDB ships
  // several of these features twice, so the merged copy needs the parent's name to collapse with
  // the other (otherwise an empty parent sits beside "Feature: Option").
  FOLD_CHOICE_INTO_PARENT: [
    "Bough and Branch",
    "Borrowed Tongues and Hides",
    "Extradimensional Mastery",
    "Frozen Haunt",
    "Martial Sorcery",
    "Primal Symbiote",
    "The Beast",
    "Tokens of the Departed",
    "Wrath of the Wild",
  ],
  // DDB models on/off toggle features as a choice with a single "Activate X" /
  // "Invoke the X" option; building that as a choice just renames the parent to
  // "X: Activate X". Suppress the choice build so the parent imports untouched.
  // Opt out per feature via KEEP_CHOICE_FEATURE.
  SINGLE_CHOICE_TOGGLE_PREFIXES: [
    "Activate ",
    "Invoke the ",
  ],
  // Replace the parent prefix on a choice document, for DDB feature names that are
  // long or repeat the subclass: "Carrion Raven Martial Maneuvers: Apex Dominance"
  // becomes "Maneuver: Apex Dominance". Use NO_FEATURE_PREFIX_NAME to drop it entirely.
  CHOICE_FEATURE_PREFIX_RENAME: {
    "Carrion Raven Martial Maneuvers": "Maneuver",
  } as Record<string, string>,
  NO_FEATURE_PREFIX_NAME: [
    "Rune Carver",
    // AU 2024 Arcane Archer hangs its shot options off the pool feature itself
    "Arcane Shot",
    "Primal Companion",
    "Giant Ancestry",
    "Arcane Shot Options",
    "Pact Boon",
    // the lands are named on their own, as the SRD's Arid / Polar / Temperate / Tropical Land
    "Circle of the Land Spells",
    // "Martial Adept",
    // "Fighting Style",
    // "Additional Fighting Style",
  ],
  // Choice options never built as documents. Most features need no entry: proficiency and
  // spellbook picks, toggles, options restating their feature, feat options that are only picks
  // or a bare ability or damage type, and species options that are a bare ability are derived from
  // DDB's choice data (DDBFeature.suppressesChoiceBuild), and an enricher that models its
  // feature's options sets noChoiceBuild. Entries left here are real options an enricher models,
  // features without fixture coverage, or exceptions to those rules (Signature Spells and Black
  // Magic cast their picks like Mystic Arcanum but import them as spells).
  NO_CHOICE_BUILD: [
    // the picks are the Trait advancement the feature carries (one option per weapon or proficiency)
    "Weapon Mastery",
    "Bonus Proficiencies",
    // lineage-and-ability options ("Drow Lineage - Charisma"), so the bare ability rule misses them
    "Elven Lineage Spells",
    "Gnomish Lineage Spells",
    "Azeroth Elven Lineage Spells",
    // Lycan hybrid form is a Foundry side enchantment toggle, the DDB Hybrid/Normal Form choice
    // sub features would duplicate it (and rename the parent, as it is a single choice)
    "Hybrid Transformation Features",
    "Nature's Ward",
    "Thieves' Cant",
    "Bond of Fang and Scale",
    "Hunter's Prey",
    "Full of Stars",
    "Twinkling Constellations",
    "Elemental Affinity (Fire)",
    "Elemental Affinity (Cold)",
    "Elemental Affinity (Lightning)",
    "Elemental Affinity (Acid)",
    "Elemental Affinity (Poison)",
    // "Draconic Ancestry",
    "Genie's Splendor",
    "Aura of Malevolence",
    "Bestial Instincts",
    "Shifting",
    "Celestial Revelation",
    "Sangromancy Savant",
    "Black Magic",
    "Giant's Power",
    "Stalker's Prowess",
    "Signature Spells",
  ],
  // features whose options take their identifier from the option's own name, as the SRD's do
  // ("thirsting-blade", not "eldritch-invocations-thirsting-blade"). The Battle Master parents are
  // "Maneuvers" (2014) and "Maneuver Options" (2024); the PHB module's maneuvers are "trip-attack".
  // metamagic picks are built from DDB's actions instead (KEEP_ACTIONS_STARTSWITH), see
  // FEATURE_IDENTIFIER_STRIPPED_PREFIXES
  OPTION_NAME_IDENTIFIERS: [
    "Eldritch Invocations",
    "Maneuvers",
    "Maneuver Options",
    "Fighting Style",
    "Additional Fighting Style",
  ],
  // features whose options are a table of spells by class level, granted always prepared
  SPELL_TABLE_OPTION_GRANTS: [
    "Circle of the Land Spells",
  ],
  NO_CHOICE_SECRET: [
    "Divine Order",
    "Divine Order: Protector",
    "Divine Order: Thaumaturge",
    "Improved Blessed Strikes: Divine Strike",
    "Improved Blessed Strikes: Potent Spellcasting",
    "Improved Blessed Strikes",
    "Circle of the Land Spells",
    "Primal Order",
    "Elemental Fury",
    "Improved Elemental Fury",
    "Improved Elemental Fury: Potent Spellcasting",
    "Improved Elemental Fury: Primal Strike",
    "Hunter's Prey",
    "Defensive Tactics",
    "Elven Lineage",
    "Armor Model",
    "Pact Boon",
    "Aspect of the Beast",
    "Arcane Shot Options",
    "Monster Grimoire",
    "Draconic Ancestry",
    "Blessed Strikes",
    "Full of Stars: Archer: Full of Stars",
    "Archer: Full of Stars",
    "Full of Stars",
    "Dragon Ancestor",
    "Draconic Ancestry",
    "Totem Spirit",
    "Totemic Attunement",
    "Variant Tiefling",
    "Genie's Vessel",
    "Reanimator's Skillset",
    "Storm Aura",
    "Vestige Spells",
  ],
  USE_ALL_CHOICES: [
    // "Primal Companion",
  ] as string[],
  USE_CHOSEN_ONLY: [
    "Elven Lineage",
    // "Pact Boon",
    "Dark Bargain",
    // "Variant Tiefling",
    // "Totem Spirit",
    // "Totemic Attunement",
    "Storm Aura",
  ] as string[],
  // Parent features whose DDB description is a dump of every option (e.g. Blood
  // Curses ships all curses). Replace it with the chosen options' own descriptions.
  REPLACE_DESCRIPTION_WITH_CHOICES: [
    "Blood Curses",
  ] as string[],
  NO_CHOICE_ACTIVITY: [
    "Mystic Arcanum (",
    // "Arcane Shot Options",
  ] as string[],
  // Choice options never appended to the parent's description. Class proficiency and spell picks
  // (bare names) and options repeating the parent's text are left out without an entry
  // (DDBFeature.isPickChoice / isChoiceDescriptionRedundant); entries here are judgement calls,
  // mostly options an enricher models or lists too long to append, plus feats and species.
  NO_CHOICE_DESCRIPTION_ADDITION: [
    // the parent's own <ul> already enumerates the options, and each option is
    // built as its own feature by AdaptiveWildShape's parseAllChoiceFeatures
    "Adaptive Wild Shape",
    // the chosen form's spirit stat block; the feature summons all three spirits
    "Semblance of Life",
    "Enchantments",
    "Advanced Enchantments",
    "Aspect of the Wilds",
    "Breath Weapon (Acid)",
    "Breath Weapon (Cold)",
    "Breath Weapon (Fire)",
    "Breath Weapon (Lightning)",
    "Breath Weapon (Poison)",
    "Eldritch Invocations",
    "Improved Elemental Fury: Potent Spellcasting",
    "Improved Elemental Fury: Primal Strike",
    "Improved Elemental Fury",
    "Nature's Ward",
    "Power of the Wilds",
    "Thieves' Cant",
    "Asmodeus's Blessing",
    "Celestial Revelation",
    "Raging Storm",
    "Storm Soul",
    "Drake Companion",
    "Bond of Fang and Scale",
    "Variable Trait",
    // "Maneuver Options",
    "Full of Stars: Archer: Full of Stars",
    "Archer: Full of Stars",
    "Full of Stars",
    "Genie's Splendor",
    "Mutate Shape",
    "Dread Allegiance",
    "Aura of Malevolence",
    "Magic Item Plans",
    "Lorwyn-Shadowmoor Origin",
    "Sangromancy Savant",
    "Fiendish Legacy",
    "Mystic Arcanum",
    "Divine Magic",
    "Giant's Power",
    "Genie Kind",
    "Ghaal'Shaarat",
    "Reanimated Companion",
    "Hybrid Transformation Features",
    "Hybrid Transformation",
    "Hunter's Bane",
    "Brand of Tethering",
    "Dark Augmentation",
    "Brand of Castigation",
    "Stalker's Prowess",
    "Aether Walk",
    "Floral Form",
    "Floral Legacy",
    "Floral Breath Weapon",
    "Floral Fortitude",
    "Transmuter's Stone",
    "Vestige Spells",
    // the only option is an "Activate" toggle whose text reads as a sheet state
    "Vermin Protectors",
  ],
  OVERRIDE_CHOICE_FEATURE: [
    "Eldritch Invocations",
  ],
  DISCARD_CHOICE_FEATURE: [
    "Fighting Style feat",
  ],
  // Fighting Style is kept: its item holds the fighting style ItemChoice, as in the dnd5e classes
  DISCARD_FEATURE_AFTER_CHOICES: [
    "Pact Boon",
    "Magic Item Plans",
    // duplicates the Martial Maneuvers rules text verbatim; only its maneuver
    // choices are wanted, and the point pool lives on Martial Maneuvers
    "Carrion Raven Martial Maneuvers",
  ],
  FORCE_FEAT_CHOICES: [
    "Dark Bargain",
  ],
};

// always-prepared feature spells DDB sends only as the feature's slot-less casting: the enricher
// builds that casting, and the spellbook gets a prepared copy that spends slots instead
export const FEATURE_SPELLS_FORCE_PREPARED = [
  "Share the Burden",
  // Magus (Mage Hand Press): always-prepared spells with a free casting
  "Broken Mirror Jutsu",
  "Nature's Mask",
];

// features whose slot-less LEVELED spells are cast activities on the feature, while the cantrips
// they grant stay in the spellbook (FEATURE_SPELLS_IGNORE drops both)
export const FEATURE_LEVELED_SPELLS_IGNORE = [
  // Warlord (KibblesTasty) Packleader: Fog Cloud, Snare and the chosen 1st-level spell spend a
  // Leadership Die; Manipulate Earth and the chosen Druid cantrip are cast normally
  "Nature's Gift",
];

export const FEATURE_SPELLS_IGNORE = [
  // Magus (Mage Hand Press): free castings and Spell Surge options are cast activities on the feature
  "Mystic Insights",
  "Spell Surge",
  "Broken Mirror Jutsu",
  "Nature's Mask",
  "Master of the Arcane",
  "Bright as Dawn",
  "Darkest Knight",
  "Enshadowed Sifu",
  "Starfinder",
  "Sylvan Savant",
  // Warlord (KibblesTasty): Leadership Dice casts are cast activities on the feature
  "Divine Right",
  "Words of Conviction",
  "Grand Decree",
  "Supernatural Dread",
  "Trackless Trails",
  "Warlord of the Wilds",
  // the chosen arcanum spell is a cast activity on the feature (warlock/MysticArcanum)
  "Mystic Arcanum (6th level)",
  "Mystic Arcanum (7th level)",
  "Mystic Arcanum (8th level)",
  "Mystic Arcanum (9th level)",
  "Mystic Arcanum (Level 6 Spell)",
  "Mystic Arcanum (Level 7 Spell)",
  "Mystic Arcanum (Level 8 Spell)",
  "Mystic Arcanum (Level 9 Spell)",
  // "Mantle of Majesty",
  "Activate Mantle of Majesty",
  "Gaseous Form",
  "Otto's Irresistible Dance",
  "Empty Body",
  "Searing Arc Strike",
  "Bewitching Whispers",
  "Dreadful Word",
  "Armor of Shadows",
  "Ascendant Step",
  "Beast Speech",
  "Eldritch Sight",
  "Chains of Carceri",
  "Far Scribe",
  "Mask of Many Faces",
  "Fiendish Vigor",
  "Gift of the Depths",
  "Master of Myriad Forms",
  "Minions of Chaos",
  "Mire the Mind",
  "Misty Visions",
  "Otherworldly Leap",
  "Sculptor of Flesh",
  "Shroud of Shadow",
  "Sign of Ill Omen",
  "Thief of Five Fates",
  "Trickster's Escape",
  "Undying Servitude",
  "Visions of Distant Realms",
  "Whispers of the Grave",
  "Return to Life",
  "Circle of Mortality",
  "Voice of Death",
  "Spirit Query",
  "Tokens of the Departed",
  "Beasts of Ill Omen",
  "Share the Burden",
  "Spiteful Curse",
  "Shape-Shifter",
  "Wondrous Alteration",
  "Undead Thralls",
  "Phantasmal Creatures",
  "Shapechanger",
  "Faithful Steed",
  "Paladin's Smite",
  "Contact Patron",
  "Steps of the Fey",
  "Fey Reinforcements",
  "Misty Wanderer",
  "Ethereal Step",
  "Dragon Companion",
  "Star Map",
  "Consult the Spirits",
  "Restorative Reagents",
  "Chemical Mastery",
  "Mapping Magic",
  "Superior Atlas",
  "War God's Blessing",
  "Curse Caster",
];

export const IGNORE_SPELLS_GRANTED_BY_CLASS_FEATURES = [
  "Faithful Summons",
  "Searing Arc Strike",
  "Bewitching Whispers",
  "Dreadful Word",
  "Armor of Shadows",
  "Ascendant Step",
  "Beast Speech",
  "Eldritch Sight",
  "Chains of Carceri",
  "Far Scribe",
  "Fiendish Vigor",
  "Gift of the Depths",
  "Mask of Many Faces",
  "Master of Myriad Forms",
  "Minions of Chaos",
  "Mire the Mind",
  "Misty Visions",
  "Otherworldly Leap",
  "Sculptor of Flesh",
  "Shroud of Shadow",
  "Sign of Ill Omen",
  "Thief of Five Fates",
  "Trickster's Escape",
  "Undying Servitude",
  "Visions of Distant Realms",
  "Whispers of the Grave",
  "Refined Reanimation",
  "Circle of Mortality",
  "Return to Life",
  "Channeler",
  "Voice of Death",
  "Spirit Query",
  "Tokens of the Departed",
  "Beasts of Ill Omen",
];

export const IGNORE_SPELLS_GRANTED_BY_FEATS = [
  "Spellfire Spark",
];

// Race and background grants decide their slot-castable copy from the trait text
// (CharacterSpellFactory.grantAllowsSlotCasting); these lists only apply when there is no text.
export const NO_GRANTED_SPELL_LIST_FEATURE_2024_INCLUDES = [
  "Argent Gleam",
];

export const NO_GRANTED_SPELL_LIST_FEATURE_2014_INCLUDES = [
  "Dragonmark",
  "Magical Detection",
  "Finder's Magic",
  "Primal Connection",
  "Healing Touch",
  "Innkeeper's Magic",
  "Spellsmith",
  "Magical Passage",
  "Scribe's Insight",
  "Guardian's Shield",
  "Shape Shadows",
  "Headwinds",
  "Wards and Seals",
];

/**
 * Class features that several classes grant under one name and that get the class identifier
 * appended to their `system.identifier`, as the dnd5e content does (`channel-divinity-cleric`).
 * Only names the system content suffixes belong here: shared features nothing addresses by
 * identifier (Weapon Mastery, Extra Attack, Spellcasting) stay plain there too.
 */
export const CLASS_SUFFIXED_FEATURE_IDENTIFIERS: string[] = [
  "Channel Divinity",
];

/** The class spell lists the "Magic Initiate (Cleric)" style feats are named after. */
const MAGIC_INITIATE_LISTS = ["Bard", "Cleric", "Druid", "Sorcerer", "Warlock", "Wizard"];

/** The house of each 2024 dragonmark feat ("Mark of Detection", "Greater Mark of Detection"). */
const DRAGONMARK_HOUSES = [
  "Detection", "Finding", "Handling", "Healing", "Hospitality", "Making",
  "Passage", "Scribing", "Sentinel", "Shadow", "Storm", "Warding",
];

/** The chromatic and metallic dragons a 2014 Dragonborn's Draconic Ancestry picks from. */
const DRAGON_COLOURS = ["Black", "Blue", "Brass", "Bronze", "Copper", "Gold", "Green", "Red", "Silver", "White"];

/**
 * Features whose `system.identifier` the official content does not take from the whole name. The PHB
 * names class feature options by the option alone (both Potent Spellcasting options share one
 * identifier), and Forge of the Artificer drops the "of" from its dragonmark feats ("mark-detection",
 * "greater-detection"). DDB splits some into several documents the official content identifies as
 * one: each "Magic Initiate (<list>)" feat is "magic-initiate", and each warlock arcanum
 * ("Mystic Arcanum (6th level)", "Mystic Arcanum (Level 6 Spell)") is "mystic-arcanum". The 2014 SRD
 * Dragonborn names its Breath Weapon options by colour alone ("breath-weapon-gold"), where DDB's
 * options are "Breath Weapon: Gold Dragon".
 */
export const FEATURE_IDENTIFIER_OVERRIDES: Record<string, string> = {
  "Blessed Strikes: Divine Strike": "divine-strike",
  "Blessed Strikes: Potent Spellcasting": "potent-spellcasting",
  "Elemental Fury: Potent Spellcasting": "potent-spellcasting",
  "Elemental Fury: Primal Strike": "primal-strike",
  ...Object.fromEntries(DRAGONMARK_HOUSES.flatMap((house): [string, string][] => [
    [`Mark of ${house}`, `mark-${house.toLowerCase()}`],
    [`Greater Mark of ${house}`, `greater-${house.toLowerCase()}`],
  ])),
  ...Object.fromEntries(MAGIC_INITIATE_LISTS.map((list): [string, string] => [`Magic Initiate (${list})`, "magic-initiate"])),
  ...Object.fromEntries([6, 7, 8, 9].flatMap((level): [string, string][] => [
    [`Mystic Arcanum (${level}th level)`, "mystic-arcanum"],
    [`Mystic Arcanum (Level ${level} Spell)`, "mystic-arcanum"],
  ])),
  ...Object.fromEntries(DRAGON_COLOURS.map((colour): [string, string] => [
    `Breath Weapon: ${colour} Dragon`, `breath-weapon-${colour.toLowerCase()}`,
  ])),
};

/**
 * Subclasses identified the same way on every dnd5e version and ruleset, keyed by the DDB name
 * without its book tag. The Dunamancy wizards drop "Magic", matching the subclass spell lists the
 * spell munch builds from DDB's "Graviturgy" and "Chronurgy" lists.
 */
export const SUBCLASS_IDENTIFIER_OVERRIDES: Record<string, string> = {
  "Chronurgy Magic": "chronurgy",
  "Graviturgy Magic": "graviturgy",
};

/**
 * 2014 subclasses whose official module does not identify them by their whole name, keyed by the
 * DDB name without its book tag. Tasha's puts the order last ("Circle of Spores" is "spores-circle").
 * Circle of the Moon has no official 2014 copy, and dnd5e 6.1 migrates the older `moon` to `circle-moon`,
 * which its Wild Shape preset reads, so every Moon druid shares that.
 */
export const SUBCLASS_IDENTIFIER_2014_OVERRIDES: Record<string, string> = {
  "College of Creation": "creation-college",
  "College of Eloquence": "eloquence-college",
  "Circle of the Moon": "circle-moon",
  "Circle of Spores": "spores-circle",
  "Circle of Stars": "stars-circle",
  "Circle of Wildfire": "wildfire-circle",
  "Path of the Beast": "beast-path",
  "Path of Wild Magic": "wild-magic-path",
};

/**
 * 2014 class features the dnd5e 2014 SRD identifies by the 2024 feature that replaced them (Ki is
 * "monks-focus"), so content written for either ruleset finds them. Keyed by the core class, so a
 * third-party class feature of the same name keeps its own identifier.
 */
export const FEATURE_IDENTIFIER_2014_CLASS_RENAMES: Record<string, Record<string, string>> = {
  Cleric: {
    "Destroy Undead": "sear-undead",
  },
  Monk: {
    "Ki": "monks-focus",
    "Ki-Empowered Strikes": "empowered-strikes",
    "Deflect Missiles": "deflect-attacks",
    "Stillness of Mind": "self-restoration",
    "Diamond Soul": "disciplined-survivor",
    "Empty Body": "superior-defense",
    "Perfect Self": "perfect-focus",
  },
  Paladin: {
    "Improved Divine Smite": "radiant-strikes",
    "Cleansing Touch": "restoring-touch",
  },
  Ranger: {
    "Natural Explorer": "deft-explorer",
    "Vanish": "natures-veil",
  },
};

/**
 * Name prefixes dropped from a feature's `system.identifier`. Option-like features built from DDB's
 * class actions rather than as options of a parent: the 2024 "Metamagic: Careful Spell" and the 2014
 * "Metamagic - Careful Spell" are both the PHB's "careful-spell". Backgrounds are parsed as
 * "Background: Acolyte" and renamed afterwards; the official content has "acolyte".
 */
export const FEATURE_IDENTIFIER_STRIPPED_PREFIXES: string[] = [
  "Metamagic: ",
  "Metamagic - ",
  "Background: ",
];

/**
 * Class features whose level scale lives on the feature's own item, as in the dnd5e content, keyed
 * by feature name with the scale identifier on that item. Rolls read it as
 * `@scale.<feature identifier>.<scale identifier>` (`@scale.brutal-strike.damage`).
 */
export const FEATURE_SCALE_VALUES: Record<string, string> = {
  "Brutal Strike": "damage",
  "Action Surge": "uses",
  "Indomitable": "uses",
  "Wild Shape": "cr",
  "Land's Aid": "roll",
  "Warrior of the Gods": "pool",
};

/**
 * Scales the installed dnd5e class or subclass carries that the importer holds on a feature under
 * another identifier (Known Forms is Wild Shape's `forms`), so they are not copied from it.
 */
export const MOVED_FOUNDRY_CLASS_SCALES: string[] = [
  "known-forms",
  "lands-aid",
];

export const FORCE_TRAIT_SPELL_ADVANCEMENT_ON_RACE: string[] = [

];

/**
 * Species traits that only apply from a character level DDB does not record: their
 * `requiredLevel` is null and the level lives only in the "Starting at 5th level" prose.
 */
export const TRAIT_REQUIRED_LEVELS: Record<string, number> = {
  // Fizban's dragonborn
  "Chromatic Warding": 5,
  "Gem Flight": 5,
  "Metallic Breath Weapon": 5,
  // Volo's aasimar subraces
  "Necrotic Shroud": 3,
  "Radiant Consumption": 3,
  "Radiant Soul": 3,
  // Mark of Handling human (Eberron)
  "The Bigger They Are": 3,
};

/**
 * Species traits that pick the variant of the species, tagged with dnd5e 6.1's `lineage` feature
 * subtype together with every choice option under them (the options carry the parent's DDB
 * definition, so they need no listing). The core five follow dnd5e's own 2024 species content;
 * the rest are the same "choose your lineage" shape in other books.
 */
export const SPECIES_LINEAGE_TRAITS: string[] = [
  // dnd5e core (2024 PHB); Draconic Ancestry is the same choice on the 2014 Dragonborn
  "Draconic Ancestry", "Elven Lineage", "Fiendish Legacy", "Giant Ancestry", "Gnomish Lineage",
  // Fizban's dragonborn, Monsters of the Multiverse kobold
  "Chromatic Ancestry", "Gem Ancestry", "Kobold Legacy", "Metallic Ancestry",
  // Steinhardt's Guide to the Eldritch Hunt, Field Guide to Floral Dragons, Northlands Worldbook,
  // The Griffon's Saddlebag (Feathren pick one Avian and one Feline ancestry, two traits)
  "Avian Ancestry", "Feathren Ancestry", "Feline Ancestry", "Floral Legacy", "Giantkin Ancestry",
  "Monstrous Lineage",
];

/**
 * Species lineage traits shaped as dnd5e's 2024 species content shapes them: the species grants the
 * trait, the trait carries an ItemChoice of its options (restricted to the `lineage` race feature
 * subtype), and each option is a `lineage` document of its own named after the lineage alone
 * ("Drow", "Abyssal"). The options' identifiers are their names, behind `optionIdentifierPrefix`
 * where the official content adds one (`fiendish-legacy-abyssal`). The official names some options
 * with a word DDB leaves off (`optionNameSuffix`: DDB's "Black Dragon" is the "Black Dragon
 * Ancestor"), and leaves a name's giant out of its identifier (`optionIdentifierDropsQualifier`:
 * "Fire's Burn (Fire Giant)" is `fires-burn`).
 *
 * Only the 2024 species whose DDB base race is `species` take this shape: other books reuse the
 * trait names (the 2014 Aereni and Valenar Elves, the Lorwyn-Shadowmoor Elf, the Frontiers of
 * Eberron Tiefling, the 2014 and Fizban's Dragonborn) and keep their choice as before.
 */
export const SPECIES_LINEAGE_CHOICE_TRAITS: Record<string, {
  species: string;
  optionIdentifierPrefix?: string;
  optionNameSuffix?: string;
  optionIdentifierDropsQualifier?: boolean;
}> = {
  "Elven Lineage": { species: "Elf" },
  // the World of Warcraft Elf (base race Elf), whose lineages (Night Elf, Void Elf) follow the same table
  "Azeroth Elven Lineage": { species: "Elf" },
  "Gnomish Lineage": { species: "Gnome" },
  "Fiendish Legacy": { species: "Tiefling", optionIdentifierPrefix: "fiendish-legacy-" },
  // each ancestor still grants its own Breath Weapon and Damage Resistance options
  // (SPECIES_ANCESTRY_GRANTS), where the official content has one Breath Weapon its ancestor enchants
  "Draconic Ancestry": { species: "Dragonborn", optionNameSuffix: " Ancestor" },
  "Giant Ancestry": { species: "Goliath", optionIdentifierDropsQualifier: true },
};

/** DDB spellings of lineage option names that differ from the book's ("Cthonic Legacy"). */
export const SPECIES_LINEAGE_OPTION_NAME_FIXES: Record<string, string> = {
  Cthonic: "Chthonic",
};

/**
 * Species whose ancestry (or other) pick decides other traits' options: the picked option grants the
 * matching option of each listed trait, so only the first is chosen. Options match on the ancestry's
 * colour, gem or name ("Black Dragon" with "Breath Weapon (Acid)" or "Breath Weapon: Black Dragon",
 * "Beauty" with "Floral Fortitude: Beauty Floral Fortitude"). A listed trait the species does not have
 * is skipped.
 *
 * perSpecies: species of one group share their traits' documents, but here the ancestry grants
 * differ. The PHB, Ravenite and Draconblood Dragonborn share the 2014 Draconic Ancestry, and only the
 * PHB Dragonborn has Damage Resistance, so a subrace (whose name is not its group's) gets its own
 * copies of the ancestry options (DDBRace.traitGroupName).
 */
export const SPECIES_ANCESTRY_GRANTS: {
  ancestry: string;
  grants: string[];
  rules?: "2014" | "2024";
  perSpecies?: boolean;
}[] = [
  { ancestry: "Draconic Ancestry", grants: ["Breath Weapon", "Damage Resistance"], rules: "2024" },
  { ancestry: "Draconic Ancestry", grants: ["Breath Weapon", "Damage Resistance"], rules: "2014", perSpecies: true },
  { ancestry: "Chromatic Ancestry", grants: ["Breath Weapon", "Draconic Resistance", "Chromatic Warding"] },
  { ancestry: "Gem Ancestry", grants: ["Breath Weapon", "Draconic Resistance"] },
  { ancestry: "Metallic Ancestry", grants: ["Breath Weapon", "Draconic Resistance"] },
  { ancestry: "Floral Legacy", grants: ["Floral Breath Weapon", "Floral Fortitude"] },
  // Scourgeborne: Feral Limbs follows the alignment picked for Born of Madness
  { ancestry: "Born of Madness", grants: ["Feral Limbs"] },
];

/** The damage type each dragon colour and Fizban's gem dragon ancestry gives. */
export const DRAGON_ANCESTRY_DAMAGE_TYPES: Record<string, string> = {
  black: "acid", blue: "lightning", brass: "fire", bronze: "lightning", copper: "acid",
  gold: "fire", green: "poison", red: "fire", silver: "cold", white: "cold",
  amethyst: "force", crystal: "radiant", emerald: "psychic", sapphire: "thunder", topaz: "necrotic",
};

/**
 * Species traits giving Advantage on saving throws against conditions, each read from its own text
 * by the SaveAdvantageVsCondition trait enricher. Left out: auras and ally-gated saves (Wild Heart,
 * Take Heart), saves against spells (Magic Resistance) and a single option's text (Kobold Legacy's
 * Defiance); a disadvantage-only wording reads as nothing.
 */
export const SPECIES_SAVE_ADVANTAGE_TRAITS: string[] = [
  "Artificial Form", "Born in Filth", "Born of Madness", "Brave", "Constant Tune",
  "Construct Resilience", "Constructed Resilience", "Deathless Nature", "Discipline",
  "Duergar Resilience", "Dwarven Resilience", "Elemental Resilience", "Fearless", "Fey Ancestry",
  "Focused Mind", "Gift of Pestilence", "Hardy", "Leviathan Will", "Lightbender",
  "Loxodon Serenity", "Mechanical Nature", "Mental Discipline", "Natural Adaptation",
  "Natural Resilience", "Poison Resilience", "Psionic Fortitude", "Resilience", "Scavenger",
  "Spectral Resilience", "Stable Stance", "Steady", "Stout Resilience", "Strong Stomach", "Toxic Adaptation",
  "Unchecked", "Undead Resilience", "Unnatural Resilience", "Unseelie Blessing", "Will of the Forsaken",
];

/** DDB choices that configure their parent rather than creating another item. */
export const NON_ITEM_CHOICE_LABELS: string[] = [
  "Strength",
  "Dexterity",
  "Constitution",
  "Intelligence",
  "Wisdom",
  "Charisma",
  "Strength Score",
  "Dexterity Score",
  "Constitution Score",
  "Intelligence Score",
  "Wisdom Score",
  "Charisma Score",
  "Fighting Style feat",
];

/**
 * DDB template expressions that are wrong at source. Matched on the exact template body and a
 * feature-name fragment; the formula replaces the whole template as an inline roll value.
 */
/**
 * Template bodies replaced by a formula, matched on the template and the owning feature's name.
 * A `dieSize` template is the faces of a die ("1d{{...}}"), and its formula is the whole die, so
 * the dice text before the template goes too.
 */
export const TEMPLATE_CORRECTIONS: { featureNameIncludes: string; template: string; formula: string; dieSize?: boolean }[] = [
  {
    // the 2024 Divine Spark die count, held as a ScaleValue on the feature by its enricher
    featureNameIncludes: "Divine Spark",
    template: "1+(classlevel/7)@rounddown,max:1+(classlevel/13)@rounddown+(classlevel/18)@rounddown",
    formula: "@scale.channel-divinity-cleric.spark",
  },
  {
    // Nakudama's Electric Bloodline tongue die, a dice ScaleValue on the feat (feat/NakudamasElectricBloodline);
    // the feat's own text and its "Electric Tongue" actions both carry the template
    featureNameIncludes: "Electric",
    template: "6+(characterlevel/5)@max:1,rounddown*2+(characterlevel/11)@rounddown*2+(characterlevel/17)@rounddown*2",
    formula: "@scale.nakudamas-electric-bloodline.tongue",
    dieSize: true,
  },
];

/**
 * Spell tables where DDB's text shortens a spell's name ("Rebuke" for Hellish Rebuke), keyed by
 * the feature that holds the table, mapping each short name to the spell's full name.
 */
export const SPELL_TABLE_NAME_EXPANSIONS: Record<string, Record<string, string>> = {
  "Apocalypse Domain Spells": {
    "Rebuke": "Hellish Rebuke",
    "Shell": "Antilife Shell",
    "Plague": "Insect Plague",
  },
  "Circle of the Symbiote Spells": {
    "Growth": "Plant Growth",
    "Terrain": "Hallucinatory Terrain",
    "Stride": "Tree Stride",
  },
};

/** Spell names that contain a list separator, so splitting a parsed spell list must not break them. */
export const SPELL_NAMES_WITH_CONJUNCTIONS: string[] = [
  "purify food and drink",
  "create or destroy water",
  "detect poison and disease",
  "detect evil and good",
  "protection from evil and good",
  "dispel evil and good",
  "antipathy/sympathy",
  "blindness/deafness",
  "enlarge/reduce",
];
