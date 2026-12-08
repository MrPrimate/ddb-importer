import logger from "../../../lib/Logger";
import DDBMonsterFactory from "../../DDBMonsterFactory";
import DDBCompanionMixin from "../DDBCompanionMixin";
import { getSRDObjects } from "./SRDObjects";
import { findSRDItemSummon, srdCreatureKey } from "./SRDItemSummonTable";

/**
 * DDB monster ids for the ordinary creatures SRD magic items and spells call, per ruleset. Giant Fly and
 * Avatar of Death are Dungeon Master's Guide monsters DDB publishes once for both rulesets; the
 * Peryton is a Monster Manual creature outside the SRD that Find Greater Steed names. The soda slime
 * and corrupted muk are Obojima: Tales from the Tall Grass monsters its potions call, one id for both.
 *
 * Every id here must also be in the proxy's no-auth summon list (NO_AUTH_SUMMON_IDS in
 * ddb-proxy-private's module/ddb/monsters.js), or users without a Patreon key cannot fetch it.
 */
const CREATURE_IDS: Record<string, { "2014": string; "2024": string }> = {
  "Adult Gold Dragon": { "2014": "16769", "2024": "5194873" },
  "Air Elemental": { "2014": "16774", "2024": "5194878" },
  "Animated Broom": { "2014": "1528953", "2024": "5194894" },
  "Ape": { "2014": "16788", "2024": "4775801" },
  "Awakened Shrub": { "2014": "16791", "2024": "5194905" },
  "Awakened Tree": { "2014": "16792", "2024": "5194906" },
  "Axe Beak": { "2014": "16793", "2024": "5194907" },
  "Baboon": { "2014": "16795", "2024": "5194910" },
  "Badger": { "2014": "16796", "2024": "4775802" },
  "Barbed Devil": { "2014": "16800", "2024": "5194917" },
  "Berserker": { "2014": "16805", "2024": "4904621" },
  "Black Bear": { "2014": "16806", "2024": "4775804" },
  "Boar": { "2014": "16812", "2024": "4775805" },
  "Bone Devil": { "2014": "16813", "2024": "5194930" },
  "Brown Bear": { "2014": "16816", "2024": "4775806" },
  "Cat": { "2014": "16820", "2024": "4775808" },
  "Clay Golem": { "2014": "16825", "2024": "5194945" },
  "Dire Wolf": { "2014": "16841", "2024": "4775812" },
  "Djinni": { "2014": "16842", "2024": "5194971" },
  "Camel": { "2014": "16819", "2024": "4775807" },
  "Dryad": { "2014": "16849", "2024": "5194977" },
  "Dust Mephit": { "2014": "16851", "2024": "5194978" },
  "Earth Elemental": { "2014": "16853", "2024": "5194980" },
  "Efreeti": { "2014": "16854", "2024": "5194981" },
  "Elephant": { "2014": "16855", "2024": "4775814" },
  "Elk": { "2014": "16857", "2024": "4775815" },
  "Fire Elemental": { "2014": "16861", "2024": "4904758" },
  "Flesh Golem": { "2014": "16863", "2024": "5194997" },
  "Frost Giant": { "2014": "16867", "2024": "5195001" },
  "Ghost": { "2014": "16871", "2024": "5195008" },
  "Giant Badger": { "2014": "16874", "2024": "4775817" },
  "Giant Boar": { "2014": "16876", "2024": "5195013" },
  "Giant Centipede": { "2014": "16877", "2024": "5195014" },
  "Giant Constrictor Snake": { "2014": "16878", "2024": "5195015" },
  "Giant Eagle": { "2014": "16881", "2024": "5195017" },
  "Giant Elk": { "2014": "16882", "2024": "5195018" },
  "Giant Fly": { "2014": "27750", "2024": "27750" },
  "Giant Goat": { "2014": "16885", "2024": "4775819" },
  "Giant Hyena": { "2014": "16886", "2024": "5195021" },
  "Giant Octopus": { "2014": "16888", "2024": "5195023" },
  "Giant Owl": { "2014": "16889", "2024": "5195024" },
  "Giant Poisonous Snake": { "2014": "16890", "2024": "5195030" },
  "Giant Rat": { "2014": "16891", "2024": "5195025" },
  "Giant Scorpion": { "2014": "16892", "2024": "5195026" },
  "Giant Spider": { "2014": "16895", "2024": "4775821" },
  "Giant Toad": { "2014": "16896", "2024": "5195029" },
  "Giant Wasp": { "2014": "16898", "2024": "5195032" },
  "Giant Weasel": { "2014": "16899", "2024": "4775822" },
  "Goat": { "2014": "16906", "2024": "4775823" },
  "Griffon": { "2014": "16913", "2024": "5195062" },
  "Hell Hound": { "2014": "16921", "2024": "5195071" },
  "Ice Devil": { "2014": "16931", "2024": "5195086" },
  "Imp": { "2014": "16933", "2024": "4775825" },
  "Incubus": { "2014": "257235", "2024": "4904793" },
  "Iron Golem": { "2014": "16935", "2024": "5195090" },
  "Jackal": { "2014": "16936", "2024": "5195091" },
  "Knight": { "2014": "16938", "2024": "4904816" },
  "Lion": { "2014": "16944", "2024": "4775826" },
  "Mastiff": { "2014": "16953", "2024": "4775828" },
  "Mummy": { "2014": "16961", "2024": "5195135" },
  "Nightmare": { "2014": "16964", "2024": "5195143" },
  "Owl": { "2014": "16974", "2024": "4775831" },
  "Panther": { "2014": "16976", "2024": "4775832" },
  "Pegasus": { "2014": "16977", "2024": "5195153" },
  "Peryton": { "2014": "17190", "2024": "5195157" },
  "Pit Fiend": { "2014": "16979", "2024": "5195162" },
  "Plesiosaurus": { "2014": "16981", "2024": "5195166" },
  "Poisonous Snake": { "2014": "16982", "2024": "4775847" },
  "Pony": { "2014": "16984", "2024": "4775833" },
  "Pteranodon": { "2014": "17093", "2024": "5195173" },
  "Rat": { "2014": "16991", "2024": "4775836" },
  "Bat": { "2014": "16802", "2024": "4775803" },
  "Frog": { "2014": "16866", "2024": "4775816" },
  "Raven": { "2014": "16992", "2024": "4775837" },
  "Rhinoceros": { "2014": "16996", "2024": "5195183" },
  "Riding Horse": { "2014": "16997", "2024": "4775839" },
  "Roc": { "2014": "16998", "2024": "5195184" },
  "Roper": { "2014": "16999", "2024": "5195185" },
  "Saber-Toothed Tiger": { "2014": "17002", "2024": "5195187" },
  "Shadow": { "2014": "17010", "2024": "5174958" },
  "Skeleton": { "2014": "17015", "2024": "4775841" },
  "Spider": { "2014": "17018", "2024": "4775844" },
  "Steam Mephit": { "2014": "17022", "2024": "5195218" },
  "Stone Golem": { "2014": "17025", "2024": "4904850" },
  "Succubus": { "2014": "17027", "2024": "4904865" },
  "Swarm of Bats": { "2014": "17028", "2024": "5195222" },
  "Swarm of Poisonous Snakes": { "2014": "17030", "2024": "5195231" },
  "Swarm of Rats": { "2014": "17032", "2024": "5195228" },
  // the 2024 Monster Manual has one swarm of insects, without the 2014 variants
  // the 2014 wasps are the flying swarm; DDB's 2024 swarm carries no Fly Speed variant
  "Swarm of Insects (Wasps)": { "2014": "301415", "2024": "5195224" },
  "Swarm of Insects (Spiders)": { "2014": "301414", "2024": "5195224" },
  "Tiger": { "2014": "17036", "2024": "4775846" },
  "Treant": { "2014": "17037", "2024": "5195236" },
  "Triceratops": { "2014": "17039", "2024": "5195238" },
  "Tyrannosaurus Rex": { "2014": "17041", "2024": "5195243" },
  // the 2024 block is the Warrior Veteran
  "Veteran": { "2014": "17045", "2024": "5195260" },
  "Warhorse": { "2014": "17049", "2024": "4775848" },
  "Water Elemental": { "2014": "17051", "2024": "5195261" },
  "Weasel": { "2014": "17052", "2024": "4775849" },
  "Will-o'-Wisp": { "2014": "17060", "2024": "5195270" },
  "Worg": { "2014": "17063", "2024": "4831031" },
  "Black Dragon Wyrmling": { "2014": "16807", "2024": "5198095" },
  "Blue Dragon Wyrmling": { "2014": "16811", "2024": "5194928" },
  "Brass Dragon Wyrmling": { "2014": "16814", "2024": "5194931" },
  "Bronze Dragon Wyrmling": { "2014": "16815", "2024": "5194933" },
  "Copper Dragon Wyrmling": { "2014": "16831", "2024": "5194952" },
  "Gold Dragon Wyrmling": { "2014": "17098", "2024": "5195051" },
  "Green Dragon Wyrmling": { "2014": "16910", "2024": "5195056" },
  "Red Dragon Wyrmling": { "2014": "16993", "2024": "5195179" },
  "Silver Dragon Wyrmling": { "2014": "17014", "2024": "5195206" },
  "White Dragon Wyrmling": { "2014": "17058", "2024": "5195268" },
  "Soda Slime": { "2014": "5322050", "2024": "5322050" },
  "Corrupted Muk": { "2014": "5321990", "2024": "5321990" },
};

/**
 * Build the named creatures for the importing ruleset. Every caller shares one folder and one key
 * per creature, so the Mastiff behind Find Steed, a Bag of Tricks and an Onyx Dog is a single
 * actor. That matters beyond tidiness: the summons compendium derives an actor's id from its
 * name and ruleset, so two keys for the same creature would fight over one document.
 *
 * Parsed monsters are matched by DDB id, never by name: with the legacy postfix setting on, a
 * 2014 monster is named "Mastiff (Legacy)".
 */
export async function getSRDCreatures(names: string[], is2014: boolean): Promise<ICompanionResult> {
  const source = is2014 ? "2014" : "2024";
  const creatures = names.filter((name) => CREATURE_IDS[name]).map((name) => ({ name, ddbId: parseInt(CREATURE_IDS[name][source]) }));
  const result: ICompanionResult = {};
  if (creatures.length === 0) return result;

  const monsterFactory = new DDBMonsterFactory();
  await monsterFactory.fetchDDBMonsterSourceData({ ids: [...new Set(creatures.map((creature) => creature.ddbId))] });
  const monsterResults = await monsterFactory.parse();

  for (const creature of creatures) {
    const stub = monsterResults.actors.find((actor) => Number(actor.flags?.ddbimporter?.id) === creature.ddbId);
    if (!stub) continue;
    result[srdCreatureKey(creature.name, is2014)] = {
      name: creature.name,
      version: "1",
      required: null,
      isJB2A: false,
      needsJB2A: false,
      needsJB2APatreon: false,
      folderName: "SRD Creatures",
      data: stub,
    };
  }
  logger.verbose("SRD creature summons result", result);
  return result;
}

/** The five steeds the 2014 spell names; the 2024 spell has its own Otherworldly Steed block. */
export async function getFindSteed2014(_data: ICompanionData): Promise<ICompanionResult> {
  return getSRDCreatures(["Warhorse", "Pony", "Camel", "Elk", "Mastiff"], true);
}

/** The six steeds Find Greater Steed (2014 only) names, from their 2014 stat blocks. */
export async function getFindGreaterSteed(_data: ICompanionData): Promise<ICompanionResult> {
  return getSRDCreatures(["Griffon", "Pegasus", "Peryton", "Dire Wolf", "Rhinoceros", "Saber-Toothed Tiger"], true);
}

/**
 * The devils the Felinobelix (Heliana's Guide to Monster Hunting: Part 2, which DDB files under the
 * 2024 rules) summons by the attuner's level, from their 2024 stat blocks.
 */
export async function getFelinobelixDevils(_data: ICompanionData): Promise<ICompanionResult> {
  return getSRDCreatures(["Imp", "Barbed Devil", "Bone Devil", "Ice Devil", "Pit Fiend"], false);
}

/** The giant forms the 2014 spell transforms vermin into; the 2024 spell has its own block. */
export async function getGiantInsect2014(_data: ICompanionData): Promise<ICompanionResult> {
  return getSRDCreatures(["Giant Centipede", "Giant Spider", "Giant Wasp", "Giant Scorpion"], true);
}

/** Every actor an SRD summoning item places: its published creatures and its object tokens. */
export async function getSRDItemSummons({ ddbParser }: ICompanionData): Promise<ICompanionResult> {
  // DDB's own name, as the enricher matched it, not a character import's nickname
  const entry = findSRDItemSummon(String(foundry.utils.getProperty(ddbParser, "ddbName") ?? ddbParser.originalName));
  if (!entry) return {};
  const creatures = entry.profiles.flatMap((profile) => (profile.creature && !profile.variant ? [profile.creature] : []));
  const objects = entry.profiles.flatMap((profile) => (profile.object ? [profile.object] : []));
  const variants: ICompanionResult = {};
  for (const profile of entry.profiles) {
    if (profile.creature && profile.variant) Object.assign(variants, await getSRDCreatureVariant(profile.creature, profile.variant, ddbParser.is2014));
  }
  return {
    ...(await getSRDCreatures(creatures, ddbParser.is2014)),
    ...variants,
    ...(await getSRDObjects(objects)),
  };
}

/**
 * An item's own copy of a published creature, under the variant's name and key, so the shared SRD
 * actor stays as printed (the Gold Canary Figurine's adult gold dragon, which can't take legendary
 * or lair actions).
 */
export async function getSRDCreatureVariant(creature: string, variant: ISRDCreatureVariant, is2014: boolean): Promise<ICompanionResult> {
  const base = Object.values(await getSRDCreatures([creature], is2014))[0];
  if (!base) return {};

  const stub = foundry.utils.deepClone(base.data) as I5eMonsterData;
  // keeps a suffix the parser added ("Adult Gold Dragon (Legacy)" with the legacy postfix setting on)
  const parsed = stub.name ?? "";
  stub.name = parsed.startsWith(creature) ? `${variant.name}${parsed.slice(creature.length)}` : variant.name;
  foundry.utils.setProperty(stub, "prototypeToken.name", stub.name);
  if (variant.withoutLegendary) stripLegendaryActions(stub);

  return {
    [srdCreatureKey(variant.name, is2014)]: { ...base, name: variant.name, data: stub },
  };
}

/**
 * Removes a parsed monster's legendary and lair actions, and the counts dnd5e tracks for them. A
 * legendary copy of a normal action ("Tail Attack") is a clone carrying the action's flags, so it is
 * found by its legendary activation instead.
 */
export function stripLegendaryActions(stub: I5eMonsterData): void {
  const kinds = ["legendary", "lair"];
  stub.items = stub.items.filter((item) => {
    if (kinds.includes(String(foundry.utils.getProperty(item, "flags.monsterMunch.type") ?? ""))) return false;
    const activities = Object.values((foundry.utils.getProperty(item, "system.activities") ?? {}) as Record<string, I5eActivity>);
    return !activities.some((activity) => kinds.includes(activity.activation?.type ?? ""));
  });
  foundry.utils.setProperty(stub, "system.resources.legact", { value: 0, max: 0 });
  foundry.utils.setProperty(stub, "system.resources.lair", { value: false, initiative: null });
  if (foundry.utils.getProperty(stub, "prototypeToken.bar2.attribute") === "resources.legact") {
    foundry.utils.setProperty(stub, "prototypeToken.bar2.attribute", null);
  }
}

/** The bare tokens the object spells place. */
export async function getFloatingDisk(_data: ICompanionData): Promise<ICompanionResult> {
  return getSRDObjects(["SRDObjectFloatingDisk"]);
}

export async function getSecretChest(_data: ICompanionData): Promise<ICompanionResult> {
  return getSRDObjects(["SRDObjectSecretChest"]);
}

/** The two plant creatures Awaken can make, from the stat blocks of the importing ruleset. */
export async function getAwaken({ ddbParser }: ICompanionData): Promise<ICompanionResult> {
  return getSRDCreatures(["Awakened Shrub", "Awakened Tree"], ddbParser.is2014);
}

/**
 * The caster's hand turned into a spider: the Spider stat block of the importing ruleset, stored
 * as its own "Creeping Hand" actor so it can take hand art without changing the shared SRD Spider.
 */
export async function getCreepingTouch({ ddbParser }: ICompanionData): Promise<ICompanionResult> {
  const rules = ddbParser.is2014 ? "2014" : "2024";
  const spider = Object.values(await getSRDCreatures(["Spider"], ddbParser.is2014))[0];
  if (!spider) return {};

  const stub = spider.data as I5eMonsterData;
  stub.name = "Creeping Hand";
  foundry.utils.setProperty(stub, "prototypeToken.name", "Creeping Hand");

  return {
    [`CreepingHand${rules}`]: {
      ...spider,
      name: "Creeping Hand",
      folderName: "Creeping Touch",
      data: await DDBCompanionMixin.addEnrichedImageData(stub, rules),
    },
  };
}
