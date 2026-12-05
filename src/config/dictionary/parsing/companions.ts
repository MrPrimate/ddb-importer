
const COMPANION_SPELLS_2014 = [
  "Summon Aberration",
  "Summon Beast",
  "Summon Celestial",
  "Summon Construct",
  "Summon Elemental",
  "Summon Fey",
  "Summon Fiend",
  "Summon Shadowspawn",
  "Summon Undead",
  "Summon Draconic Spirit",
  "Spirit of Death",
];

const MULTI_COMPANIONS_2014: Record<string, string[]> = {
  "Aberrant Spirit": ["Slaad", "Beholderkin", "Star Spawn"],
  "Bestial Spirit": ["Air", "Land", "Water"],
  "Celestial Spirit": ["Avenger", "Defender"],
  "Construct Spirit": ["Clay", "Metal", "Stone"],
  "Elemental Spirit": ["Air", "Earth", "Fire", "Water"],
  "Fey Spirit": ["Fuming", "Mirthful", "Tricksy"],
  "Fiendish Spirit": ["Demon", "Devil", "Yugoloth"],
  "Shadow Spirit": ["Fury", "Despair", "Fear"],
  "Undead Spirit": ["Ghostly", "Putrid", "Skeletal"],
  "Drake Companion": ["Acid", "Cold", "Fire", "Lightning", "Poison"],
  "Draconic Spirit": ["Chromatic", "Gem", "Metallic"],
  // "Primal Companion": ["Beast of the Land", "Beast of the Sea", "Beast of the Sky"],
};

const COMPANION_SPELLS_2024 = [
  "Summon Aberration",
  "Summon Beast",
  "Summon Celestial",
  "Summon Construct",
  "Summon Elemental",
  "Summon Fey",
  "Summon Fiend",
  "Summon Shadowspawn",
  "Summon Undead",
  "Summon Draconic Spirit",
  // "Spirit of Death",
  "Animate Objects",
  "Giant Insect",
  "Find Steed",
  "Summon Dragon",
  "Homunculus Servant",
  "Summon Plant",
  "Summon Sea Spirit",
  "Battle Familiar",
  "Summon Dinosaur",
  "Summon Shadow",
  "Summon Leviathan Avatar",
  "Fleshcrawl",
];

const MULTI_COMPANIONS_2024: Record<string, string[]> = {
  "Aberrant Spirit": ["Slaad", "Beholderkin", "Mind Flayer"],
  "Bestial Spirit": ["Air", "Land", "Water"],
  "Celestial Spirit": ["Avenger", "Defender"],
  "Construct Spirit": ["Clay", "Metal", "Stone"],
  "Elemental Spirit": ["Air", "Earth", "Fire", "Water"],
  "Fey Spirit": ["Fuming", "Mirthful", "Tricksy"],
  "Fiendish Spirit": ["Demon", "Devil", "Yugoloth"],
  "Undead Spirit": ["Ghostly", "Putrid", "Skeletal"],
  // Summon Shadow (Cthulhu by Torchlight). The 2014 Summon Shadowspawn forms are listed too, so a
  // Shadowspawn block read under these rules still builds its own three.
  "Shadow Spirit": ["Fury", "Despair", "Fear", "Infiltrator", "Assassin"],
  "Primal Companion": ["Beast of the Land", "Beast of the Sea", "Beast of the Sky"],
  "Animated Object": ["Tiny", "Small", "Medium", "Large", "Huge"],
  "Giant Insect": ["Centipede", "Spider", "Wasp"],
  "Otherworldly Steed": ["Celestial", "Fey", "Fiend"],
  // Summon Plant: the GHPG printing offers Blooming/Oaken/Thorny, the Arcana Unleashed one
  // Fungus/Tree/Vine. Only the forms named in the stat block are built, so either printing
  // yields three actors, never six.
  "Plant Spirit": ["Blooming", "Oaken", "Thorny", "Fungus", "Tree", "Vine"],
  "Battle Familiar": ["Brute", "Flyer", "Stalker"],
  "Dinosaur Spirit": ["Ankylosaur", "Triceratops", "Tyrannosaur"],
  "Sea Serpent Spirit": ["Enormous Mouth", "Glowing Lantern", "Scaled Wings"],
  "Vestige Companion": ["Celestial", "Fiend", "Undead"],
};

// Companion spells whose target is not the unoccupied space the creature appears in: Animate
// Objects targets the objects it animates.
const NON_SPACE_COMPANION_SPELLS = [
  "Animate Objects",
  // the fleshling is the target's own flayed skin
  "Fleshcrawl",
];

const COMPANION_FEATURES = [
  "Steel Defender",
  "Vestige Companion",
  "Artificer Infusions",
  "Summon Wildfire Spirit",
  // "Primal Companion",
  "Drake Companion",
  // "Drake Companion: Summon",
  // parsed as separate choice features
  "Beast of the Land",
  "Beast of the Sea",
  "Beast of the Sky",
  "Call of the Shadowseeds",
  "Brawler's Best Friend",
  "Animating Performance",
  "Grim",
  "Reanimated Companion",
];

/**
 * 2024 features that summon a spell's creatures under their own terms. The feature has no stat
 * block of its own, so its companions are built from the spell's description (Create Thrall's
 * Summon Aberration without Concentration, with temporary Hit Points). A feature has no
 * `@item.level`, so `level` is the roll data the stat block's bonuses read the slot level from:
 * Create Thrall spends a Pact Magic slot, which is always level 5 by warlock level 14.
 */
const SPELL_COMPANION_FEATURES_2024: Record<string, ISpellCompanionFeature> = {
  "Create Thrall": { spell: "Summon Aberration", level: "@spells.pact.level" },
};

const COMPANION_OPTIONS: Record<string, string[]> = {
  "Primal Companion": [
    "Beast of the Land",
    "Beast of the Sea",
    "Beast of the Sky",
  ],
  "Drake Companion": [
    "Summon",
  ],
};

const CR_SUMMONING_SPELLS_2014 = [
  "Conjure Animals",
  "Conjure Celestial",
  "Conjure Elemental",
  "Conjure Fey",
  "Conjure Minor Elementals",
  "Conjure Woodland Beings",
  "Summon Greater Demon",
  "Infernal Calling",
  "Summon Lesser Demons",
  "Find Familiar",
  "Flock of Familiars",
];

const CR_SUMMONING_SPELLS_2024 = [
  "Summon Greater Demon",
  "Infernal Calling",
  "Summon Lesser Demons",
  "Find Familiar",
];

const CR_SUMMONING_FEATURES_2014 = [
  "Wild Companion",
  "Pact Boon: Pact of the Chain",
  "Pact of the Chain",
];

const CR_SUMMONING_FEATURES_2024 = [
  "Wild Companion",
  "Eldritch Invocations: Pact of the Chain",
  "Pact of the Chain",
];

const FIND_FAMILIAR_MATCHES = [
  "Find Familiar",
  "Flock of Familiars",
  "Pact of the Chain",
  "Pact Boon: Pact of the Chain",
  "Invocation: Pact of the Chain",
  "Eldritch Invocations: Pact of the Chain",
  "Necromancy Spellbook",
  "Wild Companion",
  // Circle of Vermin: its swarm forms for Wild Companion's familiar
  "Vermin Companions",
];

const FAMILIAR_COUNTS: Record<string, string> = {
  "Flock of Familiars": "3",
};


export const COMPANIONS = {
  COMPANION_FEATURES,
  COMPANION_SPELLS_2014,
  COMPANION_SPELLS_2024,
  NON_SPACE_COMPANION_SPELLS,
  COMPANION_OPTIONS,
  SPELL_COMPANION_FEATURES_2024,
  CR_SUMMONING_SPELLS_2014,
  CR_SUMMONING_SPELLS_2024,
  CR_SUMMONING_FEATURES_2014,
  CR_SUMMONING_FEATURES_2024,
  MULTI_COMPANIONS_2014,
  MULTI_COMPANIONS_2024,
  FIND_FAMILIAR_MATCHES,
  FAMILIAR_COUNTS,
};
