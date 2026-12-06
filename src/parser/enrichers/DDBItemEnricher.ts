import DDBEnricherFactoryMixin from "./mixins/DDBEnricherFactoryMixin";
import * as GenericEnrichers from "./generic/_module";
import * as ItemEnrichers from "./item/_module";
import { utils } from "../../lib/_module";
import type DDBEnricherData from "./data/DDBEnricherData";
import { SRD_ITEM_SUMMONS } from "../companions/types/SRDItemSummonTable";
import DICTIONARY from "../../config/dictionary/dictionary";

export default class DDBItemEnricher extends DDBEnricherFactoryMixin {
  constructor({
    activityGenerator,
    notifier = null,
  }: {
    activityGenerator: TActivityGenerator;
    notifier?: NotifierV1 | null;
    fallbackEnricher?: string;
  }) {
    super({
      activityGenerator,
      effectType: "item",
      enricherType: "item",
      notifier,
      ddbActionType: "item",
    });
  }

  _defaultNameLoader(): DDBEnricherData | null {
    if (!this.name) return null;
    const itemName = utils.pascalCase(this.name);
    // via unknown: the namespace exports an abstract base (TomeOf) that is not newable
    const Enricher = (ItemEnrichers as unknown as Record<string, EnricherConstructor | undefined>)[itemName];
    if (!Enricher) {
      return null;
    }
    return new Enricher({
      ddbEnricher: this,
    });
  }

  override NAME_HINTS: Record<string, string> = {
    // Steinhardt's Guide to the Eldritch Hunt: fires its Cannonball (item/Cannon.ts)
    "Cannon (Steinhardt's)": "Cannon",
    // Steinhardt's Guide to the Eldritch Hunt: the carving's Drawn, Tattooed and Scarified records
    ...Object.fromEntries(["Drawn", "Scarified", "Tattooed"].map((form) => [`${form} Sacrificial Brand`, "Sacrificial Brand"])),
    // Valda's Spire of Secrets: Player Pack 2: one record per charm (item/WeaponCharm.ts)
    ...Object.fromEntries([
      "Arrowhead", "Blade", "Die", "Flame", "Hook", "Lance", "Lightning Bolt", "Quiver",
    ].map((charm) => [`${charm} Weapon Charm`, "Weapon Charm"])),
    ...Object.fromEntries([1, 2, 3].map((bonus) => [`Blade Weapon Charm, +${bonus}`, "Weapon Charm"])),
    // Legends of Greyhawk: Elemental Evil Rising: the initiative bonus is lost while incapacitated
    "Shield, +1 (Guardian)": "Guardian Shield",
    // World of Warcraft: Icecrown Citadel: the True State and Corrupted State records
    "Ashbringer (True State)": "Ashbringer",
    "Corrupted Ashbringer": "Ashbringer",
    // World of Warcraft: the staff's Anathema and Benediction records
    "Staff of Light and Shadow (Anathema)": "Staff of Light and Shadow",
    "Staff of Light and Shadow (Benediction)": "Staff of Light and Shadow",
    // World of Warcraft: extends its SRD summon table entry, as the Swansong Staff below does
    "Figurine of Wondrous Power (Jeweled Panther)": "Jeweled Panther Figurine",
    // One-Shot Wonders: Holiday Adventure Pack: the armor records; the staff extends its SRD summon
    // table entry, whose include hint would otherwise send it to the table's own enricher
    ...Object.fromEntries(["Leather", "Padded", "Studded Leather"].map((armor) => [`Partridge Armor (${armor})`, "Partridge Armor"])),
    "Swansong Staff": "Swansong Staff",
    // Abomination Vaults: the bomb sizes and the lash, which shares the blade's critical die
    ...Object.fromEntries(["Basic", "Moderate", "Greater", "Major"].map((size) => [`Necrotic Bomb, ${size}`, "Necrotic Bomb"])),
    "Shauth Lash": "Shauth Blade",
    // Humblewood Tales: the feather robes and the sabers' weapon records
    ...Object.fromEntries(["Corvum", "Gallus", "Luma", "Raptor", "Strig"].map((feather) => [`${feather} Feather Robe`, "Feather Robe"])),
    "Rapier of Unity": "Saber of Unity",
    "Scimitar of Unity": "Saber of Unity",
    // The Pugilist Class: the rarity, bonus and weapon records
    ...Object.fromEntries(["Uncommon", "Rare", "Very Rare"].map((rarity) => [`Animated Inks (${rarity})`, "Animated Inks"])),
    "Greatclub of Unconsciousness": "Club of Unconsciousness",
    ...Object.fromEntries([1, 2, 3].flatMap((bonus) => [
      [`Leather Jerkin +${bonus}`, "Leather Jerkin"],
      [`Spiked Collar +${bonus}`, "Spiked Collar"],
      [`Studded Collar +${bonus}`, "Studded Collar"],
    ])),
    ...Object.fromEntries(["Brass Knuckles", "Hand Claws", "Punch Knife"].map((weapon) => [`Punchdrunk Punters (${weapon})`, "Punchdrunk Punters"])),
    // Faster, Purple Worm! Everybody Dies, Vol. 1: its copy of the feather fall token
    "Feather Token (Feather Fall) (FPW)": "Feather Token (Feather Fall)",
    // Heliana's Guide to Monster Hunting: Part 1: the magitech firearms and tommybows (Reload)
    ...Object.fromEntries(["Blunderbuss", "Musket", "Pistol", "Revolver", "Rifle"].map((gun) => [`Magitech ${gun}`, "Magitech Firearm"])),
    ...Object.fromEntries(["hand", "heavy", "light"].map((bow) => [`Tommybow, ${bow}`, "Tommybow"])),
    "L'Arsène's Quadnoculars": "L'Arsène's Quadnoculars",
    "L’Arsène’s Quadnoculars": "L'Arsène's Quadnoculars",
    // The Griffon's Saddlebag: Book Two rarity records
    "Abjurer's Bangle (Uncommon)": "Abjurer's Bangle",
    "Abjurer's Bangle (Rare)": "Abjurer's Bangle",
    "Abjurer's Bangle (Very Rare)": "Abjurer's Bangle",
    "Captain's Pride (Leather)": "Captain's Pride",
    "Captain's Pride (Studded Leather)": "Captain's Pride",
    "Celestial Sunrise (Common)": "Celestial Sunrise",
    "Celestial Sunrise (Uncommon)": "Celestial Sunrise",
    // one record per bow or crossbow, and the root; an include hint would also catch the Candleflame Helm
    ...Object.fromEntries(["Bow", "Hand Crossbow", "Heavy Crossbow", "Light Crossbow", "Longbow", "Shortbow"].map((bow) => [`Candleflame ${bow}`, "Candleflame Weapon"])),
    "Djinn and Tonic (Common)": "Djinn and Tonic",
    "Djinn and Tonic (Rare)": "Djinn and Tonic",
    "Dusk Dagger (Uncommon)": "Dusk Dagger",
    "Dusk Dagger (Rare)": "Dusk Dagger",
    "Dusk Dagger (Very Rare)": "Dusk Dagger",
    "Eternal Slayer Greatsword": "Eternal Slayer",
    "Eternal Slayer Longsword": "Eternal Slayer",
    "Eternal Slayer Rapier": "Eternal Slayer",
    "Eternal Slayer Scimitar": "Eternal Slayer",
    "Eternal Slayer Shortsword": "Eternal Slayer",
    "Gentleman's Saber (Longsword)": "Gentleman's Saber",
    "Gentleman's Saber (Scimitar)": "Gentleman's Saber",
    "Hoarder's Haul (Uncommon)": "Hoarder's Haul",
    "Hoarder's Haul (Rare)": "Hoarder's Haul",
    "Hoarder's Haul (Very Rare)": "Hoarder's Haul",
    "Hour and Minute (Dagger)": "Hour and Minute",
    "Hour and Minute (Shortsword)": "Hour and Minute",
    "Ironleaf Impaler (Javelin)": "Ironleaf Impaler",
    "Ironleaf Impaler (Spear)": "Ironleaf Impaler",
    "Jo'Catian Denier (Longsword)": "Jo'Catian Denier",
    "Jo'Catian Denier (Scimitar)": "Jo'Catian Denier",
    "Jo'Catian Denier (Shortsword)": "Jo'Catian Denier",
    // one record per rarity beside the plain record (the skull's carries both rarities, the tome's
    // repeats the uncommon text)
    "Infested Cultist's Skull (Uncommon)": "Infested Cultist's Skull",
    "Infested Cultist's Skull (Very Rare)": "Infested Cultist's Skull",
    "Tome of Living Memories (Uncommon)": "Tome of Living Memories",
    "Tome of Living Memories (Rare)": "Tome of Living Memories",
    "Tome of Living Memories (Very Rare)": "Tome of Living Memories",
    // the Monster Hunter's Weapon includes hint would catch the pack; DDB drops the +2 mace's apostrophe
    "Monster Hunter's Pack": "Monster Hunter's Pack",
    "Monster Hunters Mace, +2": "Monster Hunter's Weapon",
    "Love's Embrace Greatsword": "Love's Embrace",
    "Love's Embrace Scimitar (Cold)": "Love's Embrace",
    "Love's Embrace Scimitar (Fire)": "Love's Embrace",
    "Tarrobe (Rare)": "Tarrobe",
    // the giant rune items with a spell property (item/GiantRune.ts)
    "Orb of the Stein Rune": "Giant Rune",
    "Pennant of the Vind Rune": "Giant Rune",
    "Shard of the Ise Rune": "Giant Rune",
    "Tarrobe (Legendary)": "Tarrobe",
    // The Griffon's Saddlebag: Book Two, one record per bow or crossbow (Sword of the Spelldrinker is Grim Hollow's)
    ...Object.fromEntries(["Hand Crossbow", "Heavy Crossbow", "Light Crossbow", "Longbow", "Shortbow"].map((bow) => [`${bow} of the Spelldrinker`, "Bow of the Spelldrinker"])),
    // the SRD summon table matches these too; their enrichers extend that one
    "Staff of Ruling": "Staff of Ruling",
    "Bracers of the Iron Octopus": "Bracers of the Iron Octopus",
    "Conspirator's Coat": "Conspirator's Coat",
    "Wand of Wonder": "Wand of Wonder",
    "Wand of Wonder (Legacy)": "Wand of Wonder",
    "Wand of the Alicorn": "Wand of the Alicorn",
    "Fell-Rider Chariot": "Fell-Rider Chariot",
    "Foxfire Charm": "Foxfire Charm",
    "Heartless Cage Pendant": "Heartless Cage Pendant",
    "Horn of the Wild Hunt": "Horn of the Wild Hunt",
    // the "Hellfire " include hint would otherwise send it to the Hellfire Weapon family
    "Hellfire Pitchfork": "Hellfire Pitchfork",
    // each weapon of the 2024 Sword of Vengeance table (item/SwordOfVengeance.ts); an include hint
    // would also catch the Ashen Bands of Vengeance and Light's Vengeance
    "Glaive of Vengeance": "Sword of Vengeance",
    "Greatsword of Vengeance": "Sword of Vengeance",
    "Longsword of Vengeance": "Sword of Vengeance",
    "Rapier of Vengeance": "Sword of Vengeance",
    "Scimitar of Vengeance": "Sword of Vengeance",
    "Shortsword of Vengeance": "Sword of Vengeance",
    // the weapons of sharpness maximise their dice against objects (item/SwordOfSharpness.ts)
    "Sword of Sharpness": "Sword of Sharpness",
    "Glaive of Sharpness": "Sword of Sharpness",
    "Greatsword of Sharpness": "Sword of Sharpness",
    "Longsword of Sharpness": "Sword of Sharpness",
    "Scimitar of Sharpness": "Sword of Sharpness",
    // Tearulai has its own enricher (extending Sword of Sharpness)
    // the vorpal weapons share one rule: ignore slashing resistance (item/VorpalSword.ts); Snicker-Snack
    // has its own enricher (extending Vorpal Sword)
    "Vorpal Glaive": "Vorpal Sword",
    "Vorpal Greatsword": "Vorpal Sword",
    "Vorpal Longsword": "Vorpal Sword",
    "Vorpal Scimitar": "Vorpal Sword",
    // Fizban's Treasury of Dragons crystal swords share one enricher (item/CrystalBlade.ts)
    "Crystal Greatsword": "Crystal Blade",
    "Crystal Longsword": "Crystal Blade",
    "Crystal Rapier": "Crystal Blade",
    "Crystal Scimitar": "Crystal Blade",
    "Crystal Shortsword": "Crystal Blade",
    // falling damage resistance, and a reaction for immunity (item/RaptorFeatherArmor.ts)
    "Raptor Feather Hide (Rare)": "Raptor Feather Armor",
    "Raptor Feather Hide (Very Rare)": "Raptor Feather Armor",
    "Raptor Feather Leather (Rare)": "Raptor Feather Armor",
    "Raptor Feather Leather (Very Rare)": "Raptor Feather Armor",
    "Raptor Feather Leathers": "Raptor Feather Armor",
    "Raptor Feather Studded Leather (Rare)": "Raptor Feather Armor",
    "Raptor Feather Studded Leather (Very Rare)": "Raptor Feather Armor",
    // the 2014 swords of answering, one record per sword (item/SwordOfAnswering.ts)
    "Answerer": "Sword of Answering",
    "Back Talker": "Sword of Answering",
    "Concluder": "Sword of Answering",
    "Last Quip": "Sword of Answering",
    "Rebutter": "Sword of Answering",
    "Replier": "Sword of Answering",
    "Retorter": "Sword of Answering",
    "Scather": "Sword of Answering",
    "Squelcher": "Sword of Answering",
    // damage that ignores Resistance and Immunity (item/IgnoreDamageReduction.ts)
    "Dragon-Kindled Edge": "Ignore Damage Reduction",
    "Ear Cuff of the Vampire Bat": "Ignore Damage Reduction",
    "Greaves of Dendallen": "Ignore Damage Reduction",
    "Necrolace": "Ignore Damage Reduction",
    // DDB ships the Energy Bow as per-bow copies
    "Energy Longbow": "Energy Bow",
    "Energy Shortbow": "Energy Bow",
    // trick weapons: DDB's per-form copies all import as the one weapon (item/_TrickWeapon.ts)
    "Dream Executioner (Scythe)": "Dream Executioner",
    "Dream Executioner (Maul)": "Dream Executioner",
    "Orphan's Cradle": "Orphan's Cradle",
    "Orphan’s Cradle": "Orphan's Cradle",
    "Orphan's Cradle (Morningstar)": "Orphan's Cradle",
    "Orphan’s Cradle (Morningstar)": "Orphan's Cradle",
    "Orphan's Cradle (Transformed)": "Orphan's Cradle",
    "Orphan’s Cradle (Transformed)": "Orphan's Cradle",
    "Ravenous Gazer (Glaive)": "Ravenous Gazer",
    "Ravenous Gazer (Transformed)": "Ravenous Gazer",
    "Revelations (Cleaver)": "Revelations",
    "Revelations (Whip)": "Revelations",
    "Shard of Moonlight (Longsword)": "Shard of Moonlight",
    "Shard of Moonlight (Greatsword)": "Shard of Moonlight",
    "Dawn and Dusk (Mace)": "Dawn and Dusk",
    "Dawn and Dusk (Sickle)": "Dawn and Dusk",
    "Alchemist's Fire (flask)": "Alchemist's Fire",
    "Ball Bearings (bag of 1,000)": "Ball Bearings",
    "Caltrops (bag of 20)": "Caltrops",
    // raw delerium by crystal size; the Delerium-Forged weapons and the focus are other items
    "Delerium Chip": "Delerium",
    "Delerium Crystal": "Delerium",
    "Delerium Fragment": "Delerium",
    "Delerium Geode": "Delerium",
    "Delerium Massive Cluster": "Delerium",
    "Delerium Shard": "Delerium",
    // the very rare variant alone: its cold "Coldfire Flame" toggle doubled the breath's damage
    "Kobbold Flaymefrower (Very Rare)": "Kobbold Flaymefrower Coldfire",
    "Oil (flask)": "Oil",
    "Potion of Greater Healing": "Potion of Healing (Greater)",
    "Potion of Superior Healing": "Potion of Healing (Superior)",
    "Potion of Supreme Healing": "Potion of Healing (Supreme)",
    // an exact name: the TGC printing only; "Revolver of Warning" and "Revolver, +1" are other items
    "Revolver (TGC)": "Revolver",
    // the Kwalish knowledge stones; the other Ioun stones keep DDB's modifiers
    "Ioun Stone of Historical Knowledge": "Ioun Knowledge",
    "Ioun Stone of Natural Knowledge": "Ioun Knowledge",
    "Ioun Stone of Religious Knowledge": "Ioun Knowledge",
    // the Eberron imbued wood foci, one record per wood
    "Fernian Ash Focus": "Imbued Wood Focus",
    "Irian Rosewood Focus": "Imbued Wood Focus",
    "Kythrian Manchineel Focus": "Imbued Wood Focus",
    "Lamannian Oak Focus": "Imbued Wood Focus",
    "Mabaran Ebony Focus": "Imbued Wood Focus",
    "Risian Pine Focus": "Imbued Wood Focus",
    "Shavarran Birch Focus": "Imbued Wood Focus",
    "Xorian Wenge Focus": "Imbued Wood Focus",
    // the Critical Role firearms; their bullets ("Pistol (Exandria) Bullets") are other items
    "Bad News (Exandria)": "Exandria Firearm",
    "Blunderbuss (Exandria)": "Exandria Firearm",
    "Hand Mortar (Exandria)": "Exandria Firearm",
    "Musket (Exandria)": "Exandria Firearm",
    "Palm Pistol (Exandria)": "Exandria Firearm",
    "Pepperbox (Exandria)": "Exandria Firearm",
    "Pistol (Exandria)": "Exandria Firearm",
    // 2014 printings name the delivery method; the 2024 reprints do not
    "Assassin's Blood (Ingested)": "Assassin's Blood",
    "Assassin’s Blood (Ingested)": "Assassin's Blood",
    "Burnt Othur Fumes (Inhaled)": "Burnt Othur Fumes",
    "Dust of the Mummy (Inhaled)": "Dust of the Mummy",
    "Thessaltoxin (Ingested or Injury)": "Thessaltoxin",
    // a poison with no enricher of its own; without this the "Whisper (" include hint gives it the
    // Whisper vestige's enricher and Shadow Merge
    "Ivana's Whisper (Inhaled)": "Ivana's Whisper (Inhaled)",
    "Lesser Hammock of Worlds": "Hammock of Worlds",
    // D&D Beyond Drops: the arrow, bolt, needle and bullet records (a "Climber's" include would reach
    // the Climber's Kit)
    ...Object.fromEntries(["Arrow", "Bolt", "Firearm Bullet", "Needle", "Sling Bullet"].map((piece) => [`Climber's ${piece}`, "Climber's Ammunition"])),
    // Arcana Unleashed: the arrow, bolt, needle and bullet records (a "Dispelling " include would
    // reach the Dispelling Stone)
    ...Object.fromEntries(["Arrows", "Bolts", "Firearm Bullets", "Needles", "Sling Bullets"].map((piece) => [`Dispelling ${piece}`, "Dispelling Ammunition"])),
    // Arcana Unleashed: Deadfall: one record per weapon ("Trick Dagger", "Thayan Longsword"); a "Trick "
    // include would reach Numat's Trick Tubes
    ...Object.fromEntries(["Heavy Crossbow", "Light Crossbow", "Longbow", "Musket", "Pistol", "Shortbow"].map((piece) => [`Sniper's Bracelet ${piece}`, "Sniper's Bracelet"])),
    ...Object.fromEntries(["Greatsword", "Longsword", "Scimitar"].map((piece) => [`Thayan ${piece}`, "Thayan Sword"])),
    ...Object.fromEntries(DICTIONARY.actor.proficiencies
      .filter((weapon) => weapon.type === "Weapon" && weapon.melee)
      .map((weapon) => [`Trick ${weapon.name}`, "Trick Weapon"])),
    // the "Lycan " include (Lairs of Etharis, Grim Hollow Campaign Guide) would reach the chime, and
    // the earlier "Returning " include would take the club
    "Silver Lycan Chime": "Silver Lycan Chime",
    "Lycan Returning Club": "Lycan Weapon",
    // the " of Throne's Command" include would otherwise take the Hoopak's two Throne's Command records
    "Hoopak of Throne's Command": "Hoopak",
    "Hoopak of Throne's Command (Ranged)": "Hoopak",
    // The Book of Many Things: exact names where an include would reach other items (the Clockwork
    // Amulet, the Fool's Lamp, the Amulet of the Planes)
    ...Object.fromEntries(["Chain Mail", "Plate", "Ring Mail", "Splint"].map((armor) => [`Clockwork ${armor}`, "Clockwork Armor"])),
    ...Object.fromEntries(["Double-Bladed Scimitar", "Greatsword", "Longsword", "Rapier", "Scimitar", "Shortsword"].map((sword) => [`Fool's ${sword}`, "Fool's Blade"])),
    ...Object.fromEntries(["Double-Bladed Scimitar", "Greatsword", "Longsword", "Rapier", "Scimitar", "Shortsword"].map((sword) => [`${sword} of the Planes`, "Sword of the Planes"])),
    // Humblewood: exact names, as " of the Wood" would reach the Staff of the Woodlands
    ...Object.fromEntries(["Greatsword", "Longsword", "Rapier", "Scimitar", "Shortsword"].map((sword) => [`${sword} of the Wood`, "Blade of the Wood"])),
    // Book of Ebon Tides weapon families, exact names: "Quickstep " also starts the Quickstep Clogs,
    // and "Lunar " and "Scepter " start other books' items
    ...Object.fromEntries(["Dagger", "Rapier", "Weapon"].map((weapon) => [`Frostglow ${weapon}`, "Frostglow Weapon"])),
    ...Object.fromEntries(["Dagger", "Rapier", "Weapon"].map((weapon) => [`Quickstep ${weapon}`, "Quickstep Weapon"])),
    ...Object.fromEntries(["Glaive", "Halberd", "Lance", "Lances", "Quarterstaff", "Spear"].map((weapon) => [`Lunar ${weapon}`, "Lunar Lances"])),
    ...Object.fromEntries(["Club", "Greatclub", "Light Hammer", "Mace", "Quarterstaff", "Warhammer", "Weapon"].map((weapon) => [`Scepter ${weapon}`, "Scepter Weapon"])),
    // Tales from the Shadows: one record per colour
    ...Object.fromEntries(["Bone", "Indigo", "Juniper", "Mustard", "Puce", "Slate", "Umber", "Violet"].map((colour) => [`Painted ${colour} Stone`, "Painted Stones"])),
  };

  override NAME_HINT_INCLUDES: Record<string, string> = {
    // Faster, Purple Worm! Everybody Dies, Vol. 1: one record per weapon, and the roots
    "Weapon of Blasting": "Weapon of Blasting",
    "Weapon of Cruelty": "Weapon of Cruelty",
    "Weapon of Destruction": "Weapon of Destruction",
    "Weapon of Floating": "Weapon of Floating",
    "Weapon of Living Through It": "Weapon of Living Through It",
    "Weapon of Unrealized Ambition": "Weapon of Unrealized Ambition",
    // Heliana's Guide to Monster Hunting: Part 1: one record per rarity (and weapon or armor), and the roots
    "Aboleth Ramen": "Aboleth Ramen",
    "Astral Luggage": "Astral Luggage",
    "Bomboozler": "Bomboozler",
    "Breastplank": "Breastplank",
    "Broodmother's Embrace": "Broodmother's Embrace",
    "Broodmother’s Embrace": "Broodmother's Embrace",
    "Dumpleyengs": "Dumpleyengs",
    "Haemstrike": "Haemstrike",
    "Hammer Time": "Hammer Time",
    "Heliana's Guide to Monster Hunting": "Heliana's Guide to Monster Hunting",
    "Heliana’s Guide to Monster Hunting": "Heliana's Guide to Monster Hunting",
    "Jello Shot": "Jello Shot",
    "Magnetite Curry": "Magnetite Curry",
    "Mawling Maul": "Mawling Maul",
    "Shard Crown": "Shard Crown",
    "Slime-in-a-Skull": "Slime-in-a-Skull",
    "Snow Wolf Cowl": "Snow Wolf Cowl",
    "Spelleater Tome": "Spelleater Tome",
    "Time Splitter": "Time Splitter",
    "Tongue Twister Tart": "Tongue Twister Tart",
    "Robes of Beaur": "Robes of Beaurêve",
    // every Foresight weapon, one record per weapon (item/ForesightWeapon.ts)
    "Foresight ": "Foresight Weapon",
    // every Monster Hunter's weapon, one record per weapon and bonus (item/MonsterHuntersWeapon.ts)
    "Monster Hunter's ": "Monster Hunter's Weapon",
    // every Astral Bracelet, one record per spell list (item/AstralBracelet.ts)
    "Astral Bracelet": "Astral Bracelet",
    // every Luck Blade, one record per weapon (item/LuckBlade.ts)
    "Luck Blade": "Luck Blade",
    // every True Name weapon and Bloodsbane oil (The Illrigger Revised), one record per weapon or component
    "True Name ": "True Name",
    "Bloodsbane (": "Bloodsbane",
    // The Griffon's Saddlebag: Book Two, one record per weapon, and the roots
    " of Verdict": "Weapon of Verdict",
    " of the Cobra": "Bow of the Cobra",
    " of the Twilight Valkyrie": "Bow of the Twilight Valkyrie",
    // Book of Ebon Tides armor families, one record per armor
    "Armor of the Black River": "Armor of the Black River",
    "Armor of the White Rose": "Armor of the White Rose",
    "Ebony Beetle Armor": "Ebony Beetle Armor",
    "Ghost Armor": "Ghost Armor",
    "Moonstone Banded Armor": "Moonstone Banded Armor",
    "Umbral Armor": "Umbral Armor",
    // every summoning item in the table routes to the one table-driven enricher
    ...Object.fromEntries(SRD_ITEM_SUMMONS.map((entry) => [entry.match, "SRD Summon Item"])),
    "Absorbing Tattoo": "Absorbing Tattoo",
    // Dungeon Master's Guide: one record per armor ("Mariner's Hide Armor"), and the root
    "Mariner's ": "Mariner's Armor",
    // Dungeon Master's Guide: one record per ammunition ("Bolt of Slaying"), and the root
    " of Slaying": "Ammunition of Slaying",
    // Eberron: Forge of the Artificer: one record per weapon ("Dazzling Longsword"), and the roots;
    // "Returning " also reaches Grim Hollow's returning clubs, which already carry the property
    "Dazzling ": "Dazzling Weapon",
    "Repeating Shot": "Repeating Shot",
    "Returning ": "Returning Weapon",
    // Tasha's Cauldron of Everything: one record per rarity, bonus or essence
    "Barrier Tattoo": "Barrier Tattoo",
    "Elemental Essence Shard": "Elemental Essence Shard",
    "Outer Essence Shard": "Outer Essence Shard",
    "Amulet of the Devout": "Amulet of the Devout",
    "Bloodwell Vial": "Bloodwell Vial",
    // The Wild Beyond the Witchlight: one record per color or form, and the root
    "Chromatic Rose": "Chromatic Rose",
    "Iggwilv's Cauldron": "Iggwilv's Cauldron",
    // Fizban's Treasury of Dragons: one record per bonus, and the root
    "Dragonhide Belt": "Dragonhide Belt",
    // Call of the Netherdeep: every ruidium weapon, armor and shield record, and the seven medals
    "Ruidium ": "Ruidium",
    // Keys from the Golden Vault: the Shard Solitaire root and its five gemstones
    "Shard Solitaire": "Shard Solitaire",
    // The Book of Many Things: one record per armor, weapon or ammunition (", Plate", "Longsword of ..."); the
    // two Hoopak of Throne's Command records keep the Hoopak by exact name
    "Antimagic Armor": "Antimagic Armor",
    "Armor of Fungal Spores": "Armor of Fungal Spores",
    "Armor of the Fallen": "Armor of the Fallen",
    "Armor of Weightlessness": "Armor of Weightlessness",
    "Feywrought Armor": "Feywrought Armor",
    "Gloomwrought Armor": "Gloomwrought Armor",
    "Dried Leech": "Dried Leech",
    " of Throne's Command": "Throne's Command",
    "Glimmering Moonbow": "Glimmering Moonbow",
    "Starshot ": "Starshot Crossbow",
    "Sage's Signet": "Sage's Signet",
    "Fate Dealer's Deck": "Fate Dealer's Deck",
    " of Melodies": "Bow of Melodies",
    // Bigby Presents: Glory of the Giants: the roots and their armor and sword records
    "Armor of Safeguarding": "Armor of Safeguarding",
    "Bloodshed ": "Bloodshed Blade",
    "Zephyr Armor": "Zephyr Armor",
    // Phandelver and Below: The Shattered Obelisk: every Mind Crystal type
    "Mind Crystal": "Mind Crystal",
    // Tal'Dorei Campaign Setting Reborn: the Vestiges' stage records ("(Dormant)") and the unsuffixed exalted one
    "Agony (": "Agony",
    "Armor of the Valiant Soul": "Armor of the Valiant Soul",
    "Circlet of Barbed Vision": "Circlet of Barbed Vision",
    "Condemner": "Condemner",
    "Deathwalker's Ward": "Deathwalker's Ward",
    "Honor's Last Stand": "Honor's Last Stand",
    "Kiss of the Changebringer": "Kiss of the Changebringer",
    "Mythcarver": "Mythcarver",
    "Plate of the Dawnmartyr": "Plate of the Dawnmartyr",
    "Star Razor": "Star Razor",
    "Titanstone Knuckles": "Titanstone Knuckles",
    // every Oceanic weapon record ("Oceanic Dagger") and the unmunched root
    "Oceanic ": "Oceanic Weapon",
    // Vecna: Eve of Ruin: the assembled rod and each "(First Piece)" record
    "Rod of Seven Parts": "Rod of Seven Parts",
    "Medal of ": "Netherdeep Medal",
    // the Ashen Verdict rings (Icecrown Citadel), every tier and ability variant
    "Ashen Band of ": "Ashen Band",
    // every size of the World of Warcraft elixir
    "Troll's Blood Elixir": "Troll's Blood Elixir",
    // the "Healing Patches" catalog entry and each rarity's patch
    "Healing Patch": "Healing Patch",
    "Axe of the Galloping Headsman": "Axe of the Galloping Headsman",
    "Banjo of Ol' Jericho Sticks": "Banjo of Ol' Jericho Sticks",
    "Banjo of Ol’ Jericho Sticks": "Banjo of Ol' Jericho Sticks",
    "Bell of the Dusk Mother": "Bell of the Dusk Mother",
    "Blunderbuss of the Grinning Sinner": "Blunderbuss of the Grinning Sinner",
    "Blade of the Guardian": "Evolved Item",
    "Breastplate of the Tyrant": "Evolved Item",
    "Broodslinger": "Broodslinger",
    "Cabal's Ruin": "Cabal's Ruin",
    "Clematis-tainted": "Clematis-tainted Weapon",
    "Dragon Wing": "Dragon Wing",
    "Flame Tongue": "Flame Tongue",
    "Frost Brand": "Frost Brand",
    "Ghaal'Shaarat": "Ghaal'Shaarat",
    "Goading ": "Goading Ammunition",
    // the Eberron orbs, one record per damage type
    "Orb of Shielding (": "Orb of Shielding",
    // the Ravnica guild signets and mizzium armors, one record per guild or armor
    " Guild Signet": "Guild Signet",
    "Mizzium Armor": "Mizzium Armor",
    // the Kwalish swords, one record per sword
    "Blade of the Medusa": "Blade of the Medusa",
    "Gambler's Blade": "Gambler's Blade",
    "Polymorph Blade": "Polymorph Blade",
    // the Walloping arrows, bolts, needles and bullets
    ", Walloping": "Walloping Ammunition",
    // every Hellfire Weapon record, one per weapon, and the family root
    "Hellfire ": "Hellfire Weapon",
    // every Weapon of the Sun and Moon record, one per weapon, and the family root
    " of the Sun and Moon": "Weapon of the Sun and Moon",
    // the Exceptional, Flawless and Perfect crystals, +1 to +3, and the plain one
    "Refractive Index Crystal": "Refractive Index Crystal",
    "Haemscale": "Haemscale",
    "Hammer of Thunderbolts": "Hammer of Thunderbolts",
    "Holy Avenger": "Holy Avenger",
    "Jewel of Three Prayers": "Jewel of Three Prayers",
    "Keyholes Dagger": "Keyholes Dagger",
    // the Eberron, Khyber and Siberys dragonshards
    " Dragonshard": "Dragonshard",
    // the Eberron symbiotic armor, one record per armor and the family root
    "Living Armor": "Living Armor",
    "Meat Hookshot": "Meat Hookshot",
    "Moon Sickle": "Moon Sickle",
    // every Moon-Touched Sword record, one per sword
    "Moon-Touched Sword": "Moon-Touched Sword",
    // the gem variants name their Beast form in parentheses
    "Necklace of the Beastly Familiar": "Necklace of the Beastly Familiar",
    "Pneuma Greatsword": "Pneuma Blade",
    "Precipit, the Formless": "Precipit, the Formless",
    "Pneuma Longsword": "Pneuma Blade",
    " of Grass": "Weapon of Grass",
    "of the Vampire Lily Dragon": "Vampire Lily Dragon Armor",
    "Rhythm-Maker's Drum": "Rhythm-Maker's Drum",
    // with a "(DMAU)" reprint, like Ring of Dedicated Focus and Workshop Wrecker
    "Mage Breaker": "Mage Breaker",
    "Ring of Dedicated Focus": "Ring of Dedicated Focus",
    "Rod of the Honed Mind": "Evolved Item",
    "Rod of the Pact Keeper": "Rod of the Pact Keeper",
    "Shovel of Yorgrim": "Shovel of Yorgrim",
    "Staff of Skulls": "Staff of Skulls",
    "Tordalfr's Rebuttal": "Tordalfr's Rebuttal",
    "Tordalfr’s Rebuttal": "Tordalfr's Rebuttal",
    "Tramontane ": "Tramontane Armor",
    // the 2024 records name the creature type ("Scroll of Protection (Aberrations)"), the weapon
    // ("Nine Lives Stealer Longsword", "Oathbow Longbow") and the plane ("Ring of Elemental Command (Air)")
    "Scroll of Protection": "Scroll of Protection",
    "Nine Lives Stealer": "Nine Lives Stealer",
    "Ring of Elemental Command": "Ring of Elemental Command",
    "Oathbow": "Oathbow",
    "Unstable Crumbler": "Unstable Crumbler",
    "Visage of the Old Ways": "Visage of the Old Ways",
    "Wand of Celestial Prowess": "Evolved Item",
    "Wave-Swept": "Wave-Swept Weapon",
    // the DM play-along reprints carry a "(DMLS)" or "(DMAU)" suffix
    "Tarnished Idol of Good Fortunes": "Tarnished Idol of Good Fortunes",
    "Golden Idol of Good Fortunes": "Golden Idol of Good Fortunes",
    "Potion of Tirelessness": "Potion of Tirelessness",
    "Ensorcelled Missive": "Ensorcelled Missive",
    "Traveler's Pearl": "Traveler's Pearl",
    "Crystal Ball of Ominous Portent": "Crystal Ball of Ominous Portent",
    // one record per weapon, Grim Hollow's own weapons included ("Lycan Blackpowder Pistol")
    "Lycan ": "Lycan Weapon",
    // D&D Beyond Drops: one record per armor ("Salubrious Plate Armor"), and the root
    "Salubrious ": "Salubrious Armor",
    // the Breath Weapon printing lists its rarities as "(Rare)" variants
    "Potion of Dragon's Breath": "Potion of Dragon's Breath",
    "Potion of Dragon’s Breath": "Potion of Dragon's Breath",
    "Workshop Wrecker": "Workshop Wrecker",
    "Wraps of Dyamak": "Wraps of Dyamak",
    "Wraps of Unarmed Power": "Wraps of Unarmed Power",
    "Wraps of Unarmed Prowess": "Wraps of Unarmed Power",
    "Wyrm's Breath Grenade": "Wyrm's Breath Grenade",
    " of Wounding": "Weapon of Wounding",
    // Hoopak, Forcebreaker Hoopak, Hoopak of Throne's Command and their "(Ranged)" copies
    "Hoopak": "Hoopak",
    "Lash of Shadows": "Lash of Shadows",
    "Will of the Talon": "Will of the Talon",
    "Ruin's Wake": "Ruin's Wake",
    // Explorer's Guide to Wildemount: one record per weapon or armor (", Longsword", ", Plate")
    "Acheron Blade": "Acheron Blade",
    "Corpse Slayer": "Corpse Slayer",
    "Weapon of Certain Death": "Weapon of Certain Death",
    "Last Stand Armor": "Last Stand Armor",
    // the Vestiges of Divergence and Arms of the Betrayers: one record per stage ("(Dormant)")
    "Blade of Broken Mirrors": "Blade of Broken Mirrors",
    "Danoth's Visor": "Danoth's Visor",
    "Grimoire Infinitus": "Grimoire Infinitus",
    "Grovelthrash": "Grovelthrash",
    "Hide of the Feral Guardian": "Hide of the Feral Guardian",
    "Infiltrator's Key": "Infiltrator's Key",
    "Silken Spite": "Silken Spite",
    "Verminshroud": "Verminshroud",
    "Wreath of the Prism": "Wreath of the Prism",
    "Fenthras": "Fenthras",
    "Thornpiercer": "Thornpiercer",
    // the plain mace and its "(Evil Alignment)" record build the same weapon
    "Nightbringer": "Nightbringer",
    // one record per rarity and weapon ("(Rare Glaive)") or weapon (", Longsword")
    "Terrorasque": "Terrorasque",
    // Icewind Dale: Rime of the Frostmaiden: one record per creature type or Intelligence band
    "Lantern of Tracking": "Lantern of Tracking",
    "Psi Crystal": "Psi Crystal",
    "Edge of Dissolution": "Edge of Dissolution",
    // "(Greatsword)" and "(Longsword)" records
    "Godsteel Worldcarver": "Godsteel Worldcarver",
    // "Moonsteel Dagger", "Moonsteel Rapier" and the any-weapon "Moonsteel Weapon"
    "Moonsteel ": "Moonsteel",
    // one record per stage ("(Dormant)", "(Awakened)", "(Exalted)") and the unsuffixed exalted one
    "Pyremaul": "Pyremaul",
    // the weapon variants ("Giant Slayer Mace") share the plain record's prone save
    "Giant Slayer": "Giant Slayer",
    // the staged records ("Whisper (Exalted)"); not "Whisper Jar" or "Whispering Cloak"
    "Whisper (": "Whisper",
    // the "(Greataxe)" and "(Battleaxe)" state records
    "Starmetal Solar Axe": "Starmetal Solar Axe",
    // one record per stage ("(Dormant)") and the unsuffixed exalted one
    "Mace of the Black Crown": "Mace of the Black Crown",
    // "(Uncommon)" and "(Very Rare)" records
    "Magentan Sun-Saw": "Magentan Sun-Saw",
    "Dragon's Wrath Weapon": "Dragon's Wrath Weapon",
    // Fizban's hoard items and the Stormgirdle: one record per stage ("(Wakened)", "(Dormant)")
    "Dragon-Touched Focus": "Dragon-Touched Focus",
    "Dragon Vessel": "Dragon Vessel",
    "Scaled Ornament": "Scaled Ornament",
    "Stormgirdle": "Stormgirdle",
    // fabled items: one record per level ("(Lv. 9)", "(13th Level)")
    "Shadow Grimoire": "Shadow Grimoire",
    "Skinchanger Arm Ring": "Skinchanger Arm Ring",
    "Storrbani": "Storrbani",
    "The Grave Blade": "The Grave Blade",
    "Headbanger Lute": "Headbanger Lute",
    "Gunnspier": "Gunnspier",
    "Claws of Corruption": "Claws of Corruption",
    "Flooze": "Flooze",
    "Sword of the Crimson Abbot": "Sword of the Crimson Abbot",
    "The Bloody End": "The Bloody End",
    "Moonblade": "Moonblade",
    "Starcrossed ": "Starcrossed Weapon",
    "Delerium-Forged ": "Delerium-Forged Weapon",
    // the Humblewood feather records and bow records
    "Feathered Helm": "Feathered Helm",
    "Red-Feather ": "Red-Feather Bow",
    "Ionbreaker": "Ionbreaker",
    // the "(Maul)" and "(Warhammer)" records
    "Forgemaster's Might": "Ignore Damage Reduction",
    "Forgemaster’s Might": "Ignore Damage Reduction",
  };

  ENRICHERS: Record<string, EnricherConstructor> = {
    "Cannon": ItemEnrichers.Cannon,
    "Sacrificial Brand": ItemEnrichers.SacrificialBrand,
    "Weapon Charm": ItemEnrichers.WeaponCharm,
    "Guardian Shield": ItemEnrichers.GuardianShield,
    "Ashbringer": ItemEnrichers.Ashbringer,
    "Staff of Light and Shadow": ItemEnrichers.StaffOfLightAndShadow,
    "Partridge Armor": ItemEnrichers.PartridgeArmor,
    "Necrotic Bomb": ItemEnrichers.NecroticBomb,
    "Shauth Blade": ItemEnrichers.ShauthBlade,
    "Jeweled Panther Figurine": ItemEnrichers.JeweledPantherFigurine,
    "Feather Robe": ItemEnrichers.FeatherRobe,
    "Saber of Unity": ItemEnrichers.SaberOfUnity,
    "Animated Inks": ItemEnrichers.AnimatedInks,
    "Club of Unconsciousness": ItemEnrichers.ClubOfUnconsciousness,
    "Leather Jerkin": ItemEnrichers.LeatherJerkin,
    "Spiked Collar": ItemEnrichers.SpikedCollar,
    "Studded Collar": ItemEnrichers.StuddedCollar,
    "Punchdrunk Punters": ItemEnrichers.PunchdrunkPunters,
    "Feather Token (Feather Fall)": ItemEnrichers.FeatherTokenFeatherFall,
    "Magitech Firearm": ItemEnrichers.MagitechFirearm,
    "Tommybow": ItemEnrichers.Tommybow,
    "Weapon of Blasting": ItemEnrichers.WeaponOfBlasting,
    "Weapon of Cruelty": ItemEnrichers.WeaponOfCruelty,
    "Weapon of Destruction": ItemEnrichers.WeaponOfDestruction,
    "Weapon of Floating": ItemEnrichers.WeaponOfFloating,
    "Weapon of Living Through It": ItemEnrichers.WeaponOfLivingThroughIt,
    "Weapon of Unrealized Ambition": ItemEnrichers.WeaponOfUnrealizedAmbition,
    "Aboleth Ramen": ItemEnrichers.AbolethRamen,
    "Astral Luggage": ItemEnrichers.AstralLuggage,
    "Bomboozler": ItemEnrichers.Bomboozler,
    "Breastplank": ItemEnrichers.Breastplank,
    "Broodmother's Embrace": ItemEnrichers.BroodmothersEmbrace,
    "Dumpleyengs": ItemEnrichers.Dumpleyengs,
    "Haemstrike": ItemEnrichers.Haemstrike,
    "Hammer Time": ItemEnrichers.HammerTime,
    "Heliana's Guide to Monster Hunting": ItemEnrichers.HelianasGuideToMonsterHunting,
    "Jello Shot": ItemEnrichers.JelloShot,
    "Magnetite Curry": ItemEnrichers.MagnetiteCurry,
    "Mawling Maul": ItemEnrichers.MawlingMaul,
    "Shard Crown": ItemEnrichers.ShardCrown,
    "Slime-in-a-Skull": ItemEnrichers.SlimeInASkull,
    "Snow Wolf Cowl": ItemEnrichers.SnowWolfCowl,
    "Spelleater Tome": ItemEnrichers.SpelleaterTome,
    "Time Splitter": ItemEnrichers.TimeSplitter,
    "Tongue Twister Tart": ItemEnrichers.TongueTwisterTart,
    "Robes of Beaurêve": ItemEnrichers.RobesOfBeaureve,
    "L'Arsène's Quadnoculars": ItemEnrichers.LArsenesQuadnoculars,
    "Foresight Weapon": ItemEnrichers.ForesightWeapon,
    "Sword of Sharpness": ItemEnrichers.SwordOfSharpness,
    "Sword of Vengeance": ItemEnrichers.SwordOfVengeance,
    "Absorbing Tattoo": ItemEnrichers.AbsorbingTattoo,
    "Mariner's Armor": ItemEnrichers.MarinersArmor,
    "Ammunition of Slaying": ItemEnrichers.AmmunitionOfSlaying,
    "Dazzling Weapon": ItemEnrichers.DazzlingWeapon,
    "Repeating Shot": ItemEnrichers.RepeatingShot,
    "Returning Weapon": ItemEnrichers.ReturningWeapon,
    "Barrier Tattoo": ItemEnrichers.BarrierTattoo,
    "Elemental Essence Shard": ItemEnrichers.ElementalEssenceShard,
    "Outer Essence Shard": ItemEnrichers.OuterEssenceShard,
    "Amulet of the Devout": ItemEnrichers.AmuletOfTheDevout,
    "Bloodwell Vial": ItemEnrichers.BloodwellVial,
    "Chromatic Rose": ItemEnrichers.ChromaticRose,
    "Iggwilv's Cauldron": ItemEnrichers.IggwilvsCauldron,
    "Dragonhide Belt": ItemEnrichers.DragonhideBelt,
    "Crystal Blade": ItemEnrichers.CrystalBlade,
    "Ruidium": ItemEnrichers.Ruidium,
    "Netherdeep Medal": ItemEnrichers.NetherdeepMedal,
    "Hammock of Worlds": ItemEnrichers.HammockOfWorlds,
    "Shard Solitaire": ItemEnrichers.ShardSolitaire,
    "Antimagic Armor": ItemEnrichers.AntimagicArmor,
    "Armor of Fungal Spores": ItemEnrichers.ArmorOfFungalSpores,
    "Armor of the Fallen": ItemEnrichers.ArmorOfTheFallen,
    "Armor of Weightlessness": ItemEnrichers.ArmorOfWeightlessness,
    "Feywrought Armor": ItemEnrichers.FeywroughtArmor,
    "Gloomwrought Armor": ItemEnrichers.GloomwroughtArmor,
    "Dried Leech": ItemEnrichers.DriedLeech,
    "Throne's Command": ItemEnrichers.ThronesCommand,
    "Glimmering Moonbow": ItemEnrichers.GlimmeringMoonbow,
    "Starshot Crossbow": ItemEnrichers.StarshotCrossbow,
    "Sage's Signet": ItemEnrichers.SagesSignet,
    "Fate Dealer's Deck": ItemEnrichers.FateDealersDeck,
    "Bow of Melodies": ItemEnrichers.BowOfMelodies,
    "Clockwork Armor": ItemEnrichers.ClockworkArmor,
    "Fool's Blade": ItemEnrichers.FoolsBlade,
    "Sword of the Planes": ItemEnrichers.SwordOfThePlanes,
    "Armor of Safeguarding": ItemEnrichers.ArmorOfSafeguarding,
    "Bloodshed Blade": ItemEnrichers.BloodshedBlade,
    "Zephyr Armor": ItemEnrichers.ZephyrArmor,
    "Mind Crystal": ItemEnrichers.MindCrystal,
    "Agony": ItemEnrichers.Agony,
    "Armor of the Valiant Soul": ItemEnrichers.ArmorOfTheValiantSoul,
    "Circlet of Barbed Vision": ItemEnrichers.CircletOfBarbedVision,
    "Condemner": ItemEnrichers.Condemner,
    "Deathwalker's Ward": ItemEnrichers.DeathwalkersWard,
    "Honor's Last Stand": ItemEnrichers.HonorsLastStand,
    "Kiss of the Changebringer": ItemEnrichers.KissOfTheChangebringer,
    "Mythcarver": ItemEnrichers.Mythcarver,
    "Plate of the Dawnmartyr": ItemEnrichers.PlateOfTheDawnmartyr,
    "Star Razor": ItemEnrichers.StarRazor,
    "Titanstone Knuckles": ItemEnrichers.TitanstoneKnuckles,
    "Oceanic Weapon": ItemEnrichers.OceanicWeapon,
    "Staff of Ruling": ItemEnrichers.StaffOfRuling,
    "Rod of Seven Parts": ItemEnrichers.RodOfSevenParts,
    "Ashen Band": ItemEnrichers.AshenBand,
    "Troll's Blood Elixir": ItemEnrichers.TrollsBloodElixir,
    "Acid (vial)": ItemEnrichers.AcidVial,
    "Alchemist's Fire": ItemEnrichers.AlchemistsFire,
    "Anstruth Harp": ItemEnrichers.InstrumentOfTheBards,
    "Bagpipes": ItemEnrichers.MusicalInstrumentChecks,
    "Axe of the Galloping Headsman": ItemEnrichers.AxeOfTheGallopingHeadsman,
    "Ball Bearings": ItemEnrichers.BallBearings,
    "Banjo of Ol' Jericho Sticks": ItemEnrichers.BanjoOfOlJerichoSticks,
    "Belashyrra's Beholder Crown": ItemEnrichers.BelashyrrasBeholderCrown,
    "Bell of the Dusk Mother": ItemEnrichers.BellOfTheDuskMother,
    "Blunderbuss of the Grinning Sinner": ItemEnrichers.BlunderbussOfTheGrinningSinner,
    "Bottled Bind": ItemEnrichers.FollowUpConsumable,
    "Broodslinger": ItemEnrichers.Broodslinger,
    "Kobbold Flaymefrower Coldfire": ItemEnrichers.KobboldFlaymefrowerColdfire,
    "Cabal's Ruin": ItemEnrichers.CabalsRuin,
    "Caltrops": ItemEnrichers.Caltrops,
    "Canaith Mandolin": ItemEnrichers.InstrumentOfTheBards,
    "Clematis Poison": ItemEnrichers.ClematisPoison,
    "Clematis-tainted Weapon": ItemEnrichers.ClematisTaintedWeapon,
    "Cli Lyre": ItemEnrichers.InstrumentOfTheBards,
    "Demon Breastplate": ItemEnrichers.DemonArmor,
    "Demon Chain Mail": ItemEnrichers.DemonArmor,
    "Demon Chain Shirt": ItemEnrichers.DemonArmor,
    "Demon Half Plate Armor": ItemEnrichers.DemonArmor,
    "Demon Hide Armor": ItemEnrichers.DemonArmor,
    "Demon Leather Armor": ItemEnrichers.DemonArmor,
    "Demon Padded Armor": ItemEnrichers.DemonArmor,
    "Demon Plate Armor": ItemEnrichers.DemonArmor,
    "Demon Ring Mail": ItemEnrichers.DemonArmor,
    "Demon Scale Mail": ItemEnrichers.DemonArmor,
    "Delerium": ItemEnrichers.Delerium,
    "Demon Splint Armor": ItemEnrichers.DemonArmor,
    "Demon Studded Leather": ItemEnrichers.DemonArmor,
    "Dice": ItemEnrichers.GamingSetChecks,
    "Dice Set": ItemEnrichers.GamingSetChecks,
    "Donjon's Sundering Sphere": ItemEnrichers.DonjonsSunderingSphere,
    "Doss Lute": ItemEnrichers.InstrumentOfTheBards,
    "Dragon Wing": ItemEnrichers.DragonWing,
    "Dragonchess": ItemEnrichers.GamingSetChecks,
    "Dragonchess Set": ItemEnrichers.GamingSetChecks,
    "Drum": ItemEnrichers.MusicalInstrumentChecks,
    "Dulcimer": ItemEnrichers.MusicalInstrumentChecks,
    "Everlasting Sugarbomb": ItemEnrichers.EverlastingSugarbomb,
    "Evolved Item": ItemEnrichers.EvolvedItem,
    "Exandria Firearm": ItemEnrichers.ExandriaFirearm,
    "Imbued Wood Focus": ItemEnrichers.ImbuedWoodFocus,
    "Guild Signet": ItemEnrichers.GuildSignet,
    "Mizzium Armor": ItemEnrichers.MizziumArmor,
    "Ioun Knowledge": ItemEnrichers.IounKnowledge,
    "Blade of the Medusa": ItemEnrichers.BladeOfTheMedusa,
    "Gambler's Blade": ItemEnrichers.GamblersBlade,
    "Polymorph Blade": ItemEnrichers.PolymorphBlade,
    "Many Hands": ItemEnrichers.FollowUpConsumable,
    "SRD Summon Item": ItemEnrichers.SRDSummonItem,
    "Flame Tongue": ItemEnrichers.FlameTongue,
    "Flute": ItemEnrichers.MusicalInstrumentChecks,
    "Fochlucan Bandore": ItemEnrichers.InstrumentOfTheBards,
    "Frost Brand": ItemEnrichers.FrostBrand,
    // DDB's per-state copies of the trick weapon
    "Galvanized Claw (Transformed)": ItemEnrichers.GalvanizedClaw,
    "Galvanized Claw (Untransformed)": ItemEnrichers.GalvanizedClaw,
    "Ghaal'Shaarat": ItemEnrichers.GhaalShaaratWeapon,
    "Goading Ammunition": ItemEnrichers.GoadingAmmunition,
    "Haemscale": ItemEnrichers.Haemscale,
    "Hammer of Thunderbolts": ItemEnrichers.HammerOfThunderbolts,
    "Healer's Kit": ItemEnrichers.HealersKit,
    "Hellfire Weapon": ItemEnrichers.HellfireWeapon,
    "Weapon of the Sun and Moon": ItemEnrichers.WeaponOfTheSunAndMoon,
    "Refractive Index Crystal": ItemEnrichers.RefractiveIndexCrystal,
    "Holy Avenger": ItemEnrichers.HolyAvenger,
    "Horn": ItemEnrichers.MusicalInstrumentChecks,
    "Hypnovulfen Figure": ItemEnrichers.HypnovulfenFigure,
    "Jewel of Three Prayers": ItemEnrichers.JewelOfThreePrayers,
    "Keyholes Dagger": ItemEnrichers.KeyholesDagger,
    "Lantern, Bullseye": ItemEnrichers.BullseyeLantern,
    "Lantern, Hooded": ItemEnrichers.HoodedLantern,
    "Lantern, Traveler's": ItemEnrichers.TravelersLantern,
    "Last Rites Rum": ItemEnrichers.UnarmedElementalPotion,
    "Dragonshard": ItemEnrichers.Dragonshard,
    "Living Armor": ItemEnrichers.LivingArmor,
    "Lute": ItemEnrichers.MusicalInstrumentChecks,
    "Lyre": ItemEnrichers.MusicalInstrumentChecks,
    "Mac-Fuirmidh Cittern": ItemEnrichers.InstrumentOfTheBards,
    "Moon Sickle": ItemEnrichers.MoonSickle,
    "Moon-Touched Sword": ItemEnrichers.MoonTouchedSword,
    "Orb of Shielding": ItemEnrichers.OrbOfShielding,
    "Muscle Graft": ItemEnrichers.MuscleGraft,
    "Oil": ItemEnrichers.Oil,
    "Ollamh Harp": ItemEnrichers.InstrumentOfTheBards,
    "Pan Flute": ItemEnrichers.MusicalInstrumentChecks,
    "Phoenix Rocket Sword": ItemEnrichers.PhoenixRocketSword,
    "Pistol, Automatic": ItemEnrichers.SemiautomaticPistol,
    "Playing Card Set": ItemEnrichers.GamingSetChecks,
    "Playing Cards": ItemEnrichers.GamingSetChecks,
    "Potion of Healing (Greater)": ItemEnrichers.PotionOfHealingGreater,
    "Potion of Healing (Superior)": ItemEnrichers.PotionOfHealingSuperior,
    "Potion of Healing (Supreme)": ItemEnrichers.PotionOfHealingSupreme,
    "Requiem Bliss": ItemEnrichers.Requiem,
    "Requiem Clay": ItemEnrichers.Requiem,
    "Rhythm-Maker's Drum": ItemEnrichers.RhythmMakersDrum,
    "Rifle, Automatic": ItemEnrichers.AutomaticRifle,
    "Rifle, Hunting": ItemEnrichers.HuntingRifle,
    "Necklace of the Beastly Familiar": ItemEnrichers.NecklaceOfTheBeastlyFamiliar,
    "Mage Breaker": ItemEnrichers.MageBreaker,
    "Ring of Dedicated Focus": ItemEnrichers.RingOfDedicatedFocus,
    "Ring of X-ray Vision": ItemEnrichers.RingOfXRayVision,
    "Rod of the Pact Keeper": ItemEnrichers.RodOfThePactKeeper,
    "Salamander Sauce": ItemEnrichers.UnarmedElementalPotion,
    "Shawm": ItemEnrichers.MusicalInstrumentChecks,
    "Shepherd's Bane": ItemEnrichers.ShepherdsBane,
    "Shepherd’s Bane": ItemEnrichers.ShepherdsBane,
    "Shovel of Yorgrim": ItemEnrichers.ShovelOfYorgrim,
    "Silent Hand Crossbow": ItemEnrichers.MistypedCrossbow,
    "Silent Heavy Crossbow": ItemEnrichers.MistypedCrossbow,
    "Silent Light Crossbow": ItemEnrichers.MistypedCrossbow,
    "Spell-Refueling Ring (Reaction)": ItemEnrichers.SpellRefuelingRingReaction,
    "Sphere of Annihilation": ItemEnrichers.SphereOfAnnihilation,
    "Staff of Skulls": ItemEnrichers.StaffOfSkulls,
    "Succulent Water of Life": ItemEnrichers.SucculentWaterOfLife,
    "Three-dragon ante": ItemEnrichers.GamingSetChecks,
    "Three-Dragon Ante": ItemEnrichers.GamingSetChecks,
    "Three-Dragon Ante Set": ItemEnrichers.GamingSetChecks,
    "Tramontane Armor": ItemEnrichers.TramontaneArmor,
    "Scroll of Protection": ItemEnrichers.ScrollOfProtection,
    "Nine Lives Stealer": ItemEnrichers.NineLivesStealer,
    "Ring of Elemental Command": ItemEnrichers.RingOfElementalCommand,
    "Oathbow": ItemEnrichers.Oathbow,
    "Unarmed Strike": GenericEnrichers.UnarmedStrike,
    "Vampire Lily Dragon Armor": ItemEnrichers.VampireLilyDragonArmor,
    "Viol": ItemEnrichers.MusicalInstrumentChecks,
    "Visage of the Old Ways": ItemEnrichers.VisageOfTheOldWays,
    "Walloping Ammunition": ItemEnrichers.WallopingAmmunition,
    "Warrior's Passkey": ItemEnrichers.WarriorsPasskey,
    "Wave-Swept Weapon": ItemEnrichers.WaveSweptWeapon,
    "Weapon of Grass": ItemEnrichers.WeaponOfGrass,
    "Wisteria Dragon Perfume": ItemEnrichers.WisteriaDragonPerfume,
    "Revolver": ItemEnrichers.Revolver,
    "Assassin's Blood": ItemEnrichers.AssassinsBlood,
    "Burnt Othur Fumes": ItemEnrichers.BurntOthurFumes,
    "Dust of the Mummy": ItemEnrichers.DustOfTheMummy,
    "Thessaltoxin": ItemEnrichers.Thessaltoxin,
    "Potion of Dragon's Breath": ItemEnrichers.PotionOfDragonsBreath,
    "Tarnished Idol of Good Fortunes": ItemEnrichers.TarnishedIdolOfGoodFortunes,
    "Golden Idol of Good Fortunes": ItemEnrichers.GoldenIdolOfGoodFortunes,
    "Potion of Tirelessness": ItemEnrichers.PotionOfTirelessness,
    "Ensorcelled Missive": ItemEnrichers.EnsorcelledMissive,
    "Traveler's Pearl": ItemEnrichers.TravelersPearl,
    "Salubrious Armor": ItemEnrichers.SalubriousArmor,
    "Climber's Ammunition": ItemEnrichers.ClimbersAmmunition,
    "Dispelling Ammunition": ItemEnrichers.DispellingAmmunition,
    "Crystal Ball of Ominous Portent": ItemEnrichers.CrystalBallOfOminousPortent,
    "Sniper's Bracelet": ItemEnrichers.SnipersBracelet,
    "Thayan Sword": ItemEnrichers.ThayanSword,
    "Trick Weapon": ItemEnrichers.TrickWeaponDisguise,
    "Lycan Weapon": ItemEnrichers.LycanWeapon,
    "Workshop Wrecker": ItemEnrichers.WorkshopWrecker,
    "Wraps of Dyamak": ItemEnrichers.WrapsOfDyamak,
    "Wraps of Unarmed Power": ItemEnrichers.WrapsOfUnarmedPower,
    "Wyrm's Breath Grenade": ItemEnrichers.WyrmsBreathGrenade,
    "Pneuma Blade": ItemEnrichers.PneumaBlade,
    "Tordalfr's Rebuttal": ItemEnrichers.TordalfrsRebuttal,
    "Unstable Crumbler": ItemEnrichers.UnstableCrumbler,
    "Weapon of Wounding": ItemEnrichers.WeaponOfWounding,
    "Lash of Shadows": ItemEnrichers.LashOfShadows,
    "Will of the Talon": ItemEnrichers.WillOfTheTalon,
    "Ruin's Wake": ItemEnrichers.RuinsWake,
    "Acheron Blade": ItemEnrichers.AcheronBlade,
    "Corpse Slayer": ItemEnrichers.CorpseSlayer,
    "Weapon of Certain Death": ItemEnrichers.WeaponOfCertainDeath,
    "Last Stand Armor": ItemEnrichers.LastStandArmor,
    "Blade of Broken Mirrors": ItemEnrichers.BladeOfBrokenMirrors,
    "Danoth's Visor": ItemEnrichers.DanothsVisor,
    "Grimoire Infinitus": ItemEnrichers.GrimoireInfinitus,
    "Grovelthrash": ItemEnrichers.Grovelthrash,
    "Hide of the Feral Guardian": ItemEnrichers.HideOfTheFeralGuardian,
    "Infiltrator's Key": ItemEnrichers.InfiltratorsKey,
    "Silken Spite": ItemEnrichers.SilkenSpite,
    "Verminshroud": ItemEnrichers.Verminshroud,
    "Wreath of the Prism": ItemEnrichers.WreathOfThePrism,
    "Fenthras": ItemEnrichers.Fenthras,
    "Thornpiercer": ItemEnrichers.Thornpiercer,
    "Nightbringer": ItemEnrichers.Nightbringer,
    "Terrorasque": ItemEnrichers.Terrorasque,
    "Lantern of Tracking": ItemEnrichers.LanternOfTracking,
    "Psi Crystal": ItemEnrichers.PsiCrystal,
    "Edge of Dissolution": ItemEnrichers.EdgeOfDissolution,
    "Godsteel Worldcarver": ItemEnrichers.GodsteelWorldcarver,
    "Diamond Staff": ItemEnrichers.DiamondStaff,
    "Hellfire Pitchfork": ItemEnrichers.HellfirePitchfork,
    "Infernal Chain": ItemEnrichers.InfernalChain,
    "Moonsteel": ItemEnrichers.Moonsteel,
    "Pyremaul": ItemEnrichers.Pyremaul,
    "Giant Slayer": ItemEnrichers.GiantSlayer,
    "Whisper": ItemEnrichers.Whisper,
    "Starmetal Solar Axe": ItemEnrichers.StarmetalSolarAxe,
    "Mace of the Black Crown": ItemEnrichers.MaceOfTheBlackCrown,
    "Magentan Sun-Saw": ItemEnrichers.MagentanSunSaw,
    "Blade of Forlorn Hope": ItemEnrichers.BladeOfForlornHope,
    "Bloodthirster Scimitar": ItemEnrichers.BloodthirsterScimitar,
    "Crosier of Divine Power": ItemEnrichers.CrosierOfDivinePower,
    "Eldritch Staff": ItemEnrichers.EldritchStaff,
    "Lightning Khopesh": ItemEnrichers.LightningKhopesh,
    "Shaedenstaff": ItemEnrichers.Shaedenstaff,
    "Staff of the Dream Shepherd": ItemEnrichers.StaffOfTheDreamShepherd,
    "Staff of the Reverent Warrior": ItemEnrichers.StaffOfTheReverentWarrior,
    "Witchlight Scimitar": ItemEnrichers.WitchlightScimitar,
    "Witchlight Vane": ItemEnrichers.WitchlightVane,
    "Purging Dagger": ItemEnrichers.PurgingDagger,
    "Soul-Searing Scythe": ItemEnrichers.SoulSearingScythe,
    "Kinesthetic Projection": ItemEnrichers.KinestheticProjection,
    "Dragon's Wrath Weapon": ItemEnrichers.DragonsWrathWeapon,
    "Dragon-Touched Focus": ItemEnrichers.DragonTouchedFocus,
    "Dragon Vessel": ItemEnrichers.DragonVessel,
    "Scaled Ornament": ItemEnrichers.ScaledOrnament,
    "Stormgirdle": ItemEnrichers.Stormgirdle,
    "Brambleheart Quiver": ItemEnrichers.BrambleheartQuiver,
    "Shadow Grimoire": ItemEnrichers.ShadowGrimoire,
    "Skinchanger Arm Ring": ItemEnrichers.SkinchangerArmRing,
    "Storrbani": ItemEnrichers.Storrbani,
    "The Grave Blade": ItemEnrichers.TheGraveBlade,
    "Headbanger Lute": ItemEnrichers.HeadbangerLute,
    "Gunnspier": ItemEnrichers.Gunnspier,
    "Dream Executioner": ItemEnrichers.DreamExecutioner,
    "Energy Bow": ItemEnrichers.EnergyBow,
    "Healing Patch": ItemEnrichers.HealingPatch,
    "Orphan's Cradle": ItemEnrichers.OrphansCradle,
    "Ravenous Gazer": ItemEnrichers.RavenousGazer,
    "Revelations": ItemEnrichers.Revelations,
    "Shard of Moonlight": ItemEnrichers.ShardOfMoonlight,
    "Dawn and Dusk": ItemEnrichers.DawnAndDusk,
    "Meat Hookshot": ItemEnrichers.MeatHookshot,
    "Precipit, the Formless": ItemEnrichers.PrecipitTheFormless,
    "Hoopak": ItemEnrichers.Hoopak,
    "Claws of Corruption": ItemEnrichers.ClawsOfCorruption,
    "Flooze": ItemEnrichers.Flooze,
    "Sword of the Crimson Abbot": ItemEnrichers.SwordOfTheCrimsonAbbot,
    "The Bloody End": ItemEnrichers.TheBloodyEnd,
    "Moonblade": ItemEnrichers.Moonblade,
    "Starcrossed Weapon": ItemEnrichers.StarcrossedWeapon,
    "Delerium-Forged Weapon": ItemEnrichers.DeleriumForgedWeapon,
    "Red-Feather Bow": ItemEnrichers.RedFeatherBow,
    "Feathered Helm": ItemEnrichers.FeatheredHelm,
    "Blade of the Wood": ItemEnrichers.BladeOfTheWood,
    // pascal-casing drops the "ä" and the hyphen
    "Crown of Westemär": ItemEnrichers.CrownOfWestemar,
    "Hardened Delerium-tipped Arrows": ItemEnrichers.HardenedDeleriumTippedArrows,
    "Ionbreaker": ItemEnrichers.Ionbreaker,
    "Staff of Power": ItemEnrichers.StaffOfPower,
    "Staff of the Magi": ItemEnrichers.StaffOfTheMagi,
    "Royal Incinerator": ItemEnrichers.RoyalIncinerator,
    "Hazirawn": ItemEnrichers.Hazirawn,
    "Trapper's Teeth": ItemEnrichers.TrappersTeeth,
    "Slaying Longbow": ItemEnrichers.SlayingLongbow,
    "Warhammer of Giant Felling": ItemEnrichers.WarhammerOfGiantFelling,
    "Shooting Star": ItemEnrichers.ShootingStar,
    "Gusting Blowgun": ItemEnrichers.GustingBlowgun,
    "Flail of Tiamat": ItemEnrichers.FlailOfTiamat,
    "Prismatic Javelin": ItemEnrichers.PrismaticJavelin,
    "Prototype Thunderberd": ItemEnrichers.PrototypeThunderberd,
    "Sword of Kas": ItemEnrichers.SwordOfKas,
    "Mindrazor": ItemEnrichers.Mindrazor,
    "Failed Purity Spear": ItemEnrichers.FailedPuritySpear,
    "Ignore Damage Reduction": ItemEnrichers.IgnoreDamageReduction,
    "Sword of Answering": ItemEnrichers.SwordOfAnswering,
    "Ratbite": ItemEnrichers.Ratbite,
    "Eldritch Bident": ItemEnrichers.EldritchBident,
    "Nightmare Staff": ItemEnrichers.NightmareStaff,
    "Heaven's Gavel": ItemEnrichers.HeavensGavel,
    "Astral Sea Piercer": ItemEnrichers.AstralSeaPiercer,
    "Club of the Rook": ItemEnrichers.ClubOfTheRook,
    "Chillspike": ItemEnrichers.Chillspike,
    "Vorpal Sword": ItemEnrichers.VorpalSword,
    "Raptor Feather Armor": ItemEnrichers.RaptorFeatherArmor,
    "Spellsword": ItemEnrichers.Spellsword,
    "Fife of Dragonsong": ItemEnrichers.FifeOfDragonsong,
    "Warhammer of Eruptions": ItemEnrichers.WarhammerOfEruptions,
    "Chitinous Club of c'Naazo": ItemEnrichers.ChitinousClubOfCNaazo,
    "Sunforger": ItemEnrichers.Sunforger,
    "Reaper's Scream": ItemEnrichers.ReapersScream,
    "Armor of the Black River": ItemEnrichers.ArmorOfTheBlackRiver,
    "Armor of the White Rose": ItemEnrichers.ArmorOfTheWhiteRose,
    "Ebony Beetle Armor": ItemEnrichers.EbonyBeetleArmor,
    "Ghost Armor": ItemEnrichers.GhostArmor,
    "Moonstone Banded Armor": ItemEnrichers.MoonstoneBandedArmor,
    "Umbral Armor": ItemEnrichers.UmbralArmor,
    "Frostglow Weapon": ItemEnrichers.FrostglowWeapon,
    "Quickstep Weapon": ItemEnrichers.QuickstepWeapon,
    "Lunar Lances": ItemEnrichers.LunarLances,
    "Scepter Weapon": ItemEnrichers.ScepterWeapon,
    "Painted Stones": ItemEnrichers.PaintedStones,
    "True Name": ItemEnrichers.TrueName,
    "Bloodsbane": ItemEnrichers.Bloodsbane,
    "Abjurer's Bangle": ItemEnrichers.AbjurersBangle,
    "Captain's Pride": ItemEnrichers.CaptainsPride,
    "Celestial Sunrise": ItemEnrichers.CelestialSunrise,
    "Candleflame Weapon": ItemEnrichers.CandleflameWeapon,
    "Djinn and Tonic": ItemEnrichers.DjinnAndTonic,
    "Dusk Dagger": ItemEnrichers.DuskDagger,
    "Eternal Slayer": ItemEnrichers.EternalSlayer,
    "Gentleman's Saber": ItemEnrichers.GentlemansSaber,
    "Hoarder's Haul": ItemEnrichers.HoardersHaul,
    "Hour and Minute": ItemEnrichers.HourAndMinute,
    "Ironleaf Impaler": ItemEnrichers.IronleafImpaler,
    "Jo'Catian Denier": ItemEnrichers.JoCatianDenier,
    "Infested Cultist's Skull": ItemEnrichers.InfestedCultistsSkull,
    "Tome of Living Memories": ItemEnrichers.TomeOfLivingMemories,
    "Monster Hunter's Weapon": ItemEnrichers.MonsterHuntersWeapon,
    "Astral Bracelet": ItemEnrichers.AstralBracelet,
    "Luck Blade": ItemEnrichers.LuckBlade,
    "Love's Embrace": ItemEnrichers.LovesEmbrace,
    "Tarrobe": ItemEnrichers.Tarrobe,
    "Giant Rune": ItemEnrichers.GiantRune,
    "Weapon of Verdict": ItemEnrichers.WeaponOfVerdict,
    "Bow of the Cobra": ItemEnrichers.BowOfTheCobra,
    "Bow of the Spelldrinker": ItemEnrichers.BowOfTheSpelldrinker,
    "Bow of the Twilight Valkyrie": ItemEnrichers.BowOfTheTwilightValkyrie,
  };

  FALLBACK_ENRICHERS: Record<string, EnricherConstructor> = {};

  /**
   * The DMG firearms by DDB's base weapon name (a weapon record's `type`). A magic copy with no
   * enricher of its own ("Laser Pistol, +1", "Vicious Revolver", "Shotgun of Warning") takes its
   * base firearm's enricher, so it keeps the magazine and the Reload activities.
   */
  FIREARM_FALLBACK_ENRICHERS: Record<string, EnricherConstructor> = {
    "Antimatter Rifle": ItemEnrichers.AntimatterRifle,
    "Laser Pistol": ItemEnrichers.LaserPistol,
    "Laser Rifle": ItemEnrichers.LaserRifle,
    "Pistol, Automatic": ItemEnrichers.SemiautomaticPistol,
    "Semiautomatic Pistol": ItemEnrichers.SemiautomaticPistol,
    "Revolver": ItemEnrichers.Revolver,
    "Rifle, Automatic": ItemEnrichers.AutomaticRifle,
    "Rifle, Hunting": ItemEnrichers.HuntingRifle,
    "Shotgun": ItemEnrichers.Shotgun,
  };

  /** Set when the loaded enricher is the base firearm's, read by `_ReloadFirearm.supported`. */
  firearmFallback = false;

  /** The base firearm enricher for a DMG firearm record, by DDB's base weapon name. */
  get firearmEnricher(): EnricherConstructor | undefined {
    const definition = foundry.utils.getProperty(this.ddbParser, "ddbDefinition") as
      { filterType?: string; type?: string; isHomebrew?: boolean } | undefined;
    return definition?.filterType === "Weapon" && !definition.isHomebrew && definition.type
      ? this.FIREARM_FALLBACK_ENRICHERS[definition.type]
      : undefined;
  }

  /**
   * A weapon family enricher with a `withFirearm` composer (Hellfire Weapon) wraps the base
   * firearm's enricher on a firearm record, so the family's own effects come with the magazine.
   */
  override _loadEnricherData(): DDBEnricherData | null {
    this.firearmFallback = false;
    const Family = this.ENRICHERS[this.hintName!] as
      (EnricherConstructor & { withFirearm?: (firearm: EnricherConstructor) => EnricherConstructor }) | undefined;
    const Firearm = Family?.withFirearm ? this.firearmEnricher : undefined;
    // firearmEnricher already excludes homebrew records
    if (Family?.withFirearm && Firearm) {
      this.firearmFallback = true;
      const Composed = Family.withFirearm(Firearm);
      return new Composed({ ddbEnricher: this });
    }
    return super._loadEnricherData();
  }

  override _loadFallbackEnricherData(): void {
    this.firearmFallback = false;
    const Firearm = this.firearmEnricher;
    if (Firearm) {
      this.firearmFallback = true;
      this.loadedEnricher = new Firearm({ ddbEnricher: this });
      return;
    }
    super._loadFallbackEnricherData();
  }
}
