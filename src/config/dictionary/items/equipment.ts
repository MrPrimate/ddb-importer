interface ArmorType {
  name: string;
  id: number;
  value: TArmorType | "bonus" | "clothing" | null;
}

export interface Equipment {
  armorType: ArmorType[];
  priceFormulas: Record<string, string>;
  dmg2024Price: Record<string, string>;
  CLOTHING_ITEMS: string[];
  EQUIPMENT_TRINKET: string[];
  LOOT_ITEM: string[];
  LOOT_ITEM_2024: string[];
  LOOT_TYPES: Record<string, string>;
  NON_CONTAINERS: string[];
  CONSUMABLE_WONDROUS_ITEMS: string[];
  CONSUMABLE_TRINKETS: string[];
  SPENT_TRINKETS: string[];
  POTIONS: string[];
  VIAL_GEAR: string[];
  AMMUNITION: string[];
}

export const EQUIPMENT: Equipment = {
  armorType: [
    { name: "Light Armor", id: 1, value: "light" },
    { name: "Medium Armor", id: 2, value: "medium" },
    { name: "Heavy Armor", id: 3, value: "heavy" },
    { name: "Shield", id: 4, value: "shield" },
    { name: "Unarmored", id: 0, value: null },
    { name: "Unarmored Defense", id: -1, value: null },
    { name: "Natural Armor", id: -2, value: "natural" },
    { name: "Magical Bonus", id: -3, value: "bonus" },
    { name: "Clothing", id: -4, value: "clothing" },
  ],
  priceFormulas: {
    "common": "1d6 * 10",
    "uncommon": "1d6 * 100",
    "rare": "2d10 * 1000",
    "veryRare": "1d4 * 10000",
    "legendary": "2d6 * 25000",
    "artifact": "2d10 * 50000",
  },
  dmg2024Price: {
    "common": "100",
    "uncommon": "400",
    "rare": "4000",
    "veryRare": "40000",
    "legendary": "200000",
    "artifact": "",
  },
  CLOTHING_ITEMS: [
    "Helm",
    "Boots",
    "Snowshoes",
    "Crampons",
    "Vestments",
    "Saddle, Exotic",
    "Saddle, Military",
    "Saddle, Pack",
    "Saddle, Riding",
    // the 2024 printings' names
    "Exotic Saddle",
    "Military Saddle",
    "Riding Saddle",
    "Robe",
    // outfits worn for their benefit, which DDB sends untagged as Adventuring Gear (else a one-use
    // consumable): Heroes of the Borderlands and Heroes of Faerûn
    "Borderlands Tabard",
    "Bright Fungal Cloak",
    "Cultist's Robe",
    "Desert Clothing",
    "Devil Mask",
    "Garb of Light and Shadow",
    "Genie Robe",
    "Monster Camouflage",
    "Warm Fungal Clothing",
    "Winter Camouflage",
    // Northlands Worldbook gear worn for its benefit
    "Jotunskull Helm",
    "Skates",
    "Skis",
    "Snow Goggles",
    "Snow Visor",
  ],
  EQUIPMENT_TRINKET: [
    "Canoe",
    "Censer",
    "Climber's Kit",
    "Crowbar",
    "Grappling Hook",
    "Grenade Launcher",
    "Hammer",
    "Hammer, Sledge",
    "Hourglass",
    "Ladder (10 foot)",
    // Heroes of Faerûn, untagged Adventuring Gear (else a one-use consumable)
    "Locking Spellbook",
    "Mess Kit",
    "Mirror, Steel",
    "Pick, Miner's",
    "Pole (10-foot)",
    "Shovel",
    "Signal Whistle",
    "Small Knife",
    "Spellbook",
    "Spyglass",
    "Tent, Two-Person",
    "Tinderbox",
    "Whetstone",
  ],
  LOOT_ITEM: [
    "Abacus",
    "Barding",
    "Basic Fishing Equipment",
    "Bedroll",
    "Bell",
    "Bit and Bridle",
    "Blanket",
    "Block and Tackle",
    "Book",
    // a pet (Heroes of Faerûn), with its own stat block
    "Flying Snake",
    "Magnifying Glass",
    // reusable: it catches rainwater rather than being used up (Tomb of Annihilation)
    "Rain Catcher",
    "Scale, Merchant's",
    "Signet Ring",
    "String",
    // The Lord of the Rings Roleplaying, untagged Adventuring Gear (else a one-use consumable)
    "Pocket-Handkerchief",
    // Where Evil Lives handouts: tomes, notes, deeds, a contract, a compass, an egg and a monument,
    // none of them used up by reading or holding them
    "Ashyra's Research Notes",
    "Battle Master's Compendium",
    "Crog's Guide to Disarming Magic Traps",
    "Deed to Addlecove Castle",
    "Dragon Compass",
    "Griffon Egg",
    "House Deed",
    "Kiona's Notes",
    "Monument of Molten Blades",
    "Soulstone Grimoire",
    "Unsigned Infernal Contract",
  ],
  // 2024 Player's Handbook gear the official copies ship as plain loot (DDB tags some "Consumable");
  // other books' records of the same name (Humblewood's 20-use Perfume) keep their own type
  LOOT_ITEM_2024: [
    "Map",
    "Paper",
    "Parchment",
    "Perfume",
    "Pole",
    "Tent",
    "Mirror",
    "Ladder",
  ],
  LOOT_TYPES: {
    "Gemstone": "gem",
    "Gem": "gem",
    "Art Object": "art",
    "Art": "art",
    "Material": "material",
    "Resource": "resource",
    "Treasure": "treasure",
    "Adventuring Gear": "gear",
    "Junk": "junk",
  },
  NON_CONTAINERS: [
    "Apparatus of the Crab",
    "Folding Boat",
    "Instant Fortress",
    "Carpet of Flying (3 ft. x 5 ft.)",
    "Carpet of Flying (4 ft. x 6 ft.)",
    "Carpet of Flying (5 ft. x 7 ft.)",
    "Carpet of Flying (6 ft. x 9 ft.)",
    "Apparatus of Kwalish",
    "Daern's Instant Fortress",
    // "Flying Chariot",
    "Cauldron of Plenty",
    "Flying Broomstick",
    // its grown arrows and command word need uses and activities, which a container cannot hold
    "Brambleheart Quiver",
    // Acquisitions Incorporated franchise items whose storage is incidental to their activities
    "Cartographer's Map Case",
    "Voting Kit",
    "Portfolio Keeper",
    // Northlands Worldbook: a flagon with a once-a-day enchantment
    "Mug of Friendship",
  ],
  CONSUMABLE_WONDROUS_ITEMS: [
    // also matches the "Healing Patches" catalog entry
    "Healing Patch",
  ],
  CONSUMABLE_TRINKETS: [
    "Perfume of Bewitching",
    "Ale Seed",
    "Pressure Capsule",
    "Bonfire Seed",
    "Feather Token",
    "Rain and Thunder Seed",
    "Stallion Seed",
    "Pot of Awakening",
    "Moodmark Paint",
    "Planter Kernels",
    "Tossable Kernels",
    "Orchard Seed",
    "Luckleaf",
    "Poison Popper",
    "Aurora Dust",
    "Quaal's Feather Token",
    "Paper Bird",
    "Deck of Illusions",
    "Baffled Candle",
    // a candle of 60 minutes burnt down by use (the official item is a consumable)
    "Candle of the Deep",
    "Egg of Primal Water",
    "Gnashing Key",
    "Balloon Pack",
    "Pixie Dust",
    "Life Tether Ankh",
    "Road Seed",
    "Knightly Seed",
    // Book of Ebon Tides seeds DDB types as plain wondrous trinkets
    "Dragon Seed",
    "Forest Seed",
    "Messenger Owl Seed",
    // "Wind Fan",
    "Tossable Kernels",
    "Tavern Seed",
    "Bridge Seed",
    "Instaprint Camera",
    // "Guardian Spheres",
    "Planter Kernels",
    "Deck of Miscellany",
    "Smokepowder",
    // "Propeller Helm",
  ],
  // mundane trinket consumables DDB does not tag "Consumable" that a use still spends, so each use
  // takes one from the stack
  SPENT_TRINKETS: [
    "Insect Repellent-Incense",
    "Insect Repellent-Salve",
    "Tej",
    // Humblewood Tales: a bar eaten from the stack
    "Steppe Rations",
    // Where Evil Lives: a dose of balm, and a sphere the ritual destroys
    "Balm of Shifting Form",
    "Spell Form of Erasure",
  ],
  POTIONS: [
    "Melon Soda",
    "Cola Soda",
    "Fish Sauce Soda",
    "Soda (Cursed)",
    "Canister of Vreyval's Soothing Tea",
    "Eyedrops of Clarity",
    "Flask",
  ],
  // adventuring gear sold by the vial or flask whose name does not say so (mostly the 2024 printings);
  // they are potion consumables, used up as official ships them
  VIAL_GEAR: [
    "Acid",
    "Alchemist's Fire",
    "Antitoxin",
    "Holy Water",
    "Oil",
  ],
  AMMUNITION: [
    "Bag of Bellstones",
  ],
};
