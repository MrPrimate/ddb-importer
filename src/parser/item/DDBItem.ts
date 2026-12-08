import { DICTIONARY } from "../../config/_module";
import type { IPublisherAmmunitionType } from "../../config/dictionary/items/ammunition";
import { utils, logger, CompendiumHelper, DDBSources, DDBToolProficiencies, ItemRarity } from "../../lib/_module";
import { DDBItemActivity } from "../activities/_module";
import { DDBItemEnricher, Effects } from "../enrichers/_module";
import MagicItemMaker from "./MagicItemMaker";
import ItemDescriptionSpells from "./ItemDescriptionSpells";
import Vestige from "./Vestige";
import { addRestrictionFlags } from "../../effects/restrictions";
import { weaponMaterialVariant } from "../lib/WeaponMastery";
import { DDBTable, DDBReferenceLinker, DDBModifiers, DDBDataUtils, DDBDescriptions, SystemHelpers } from "../lib/_module";
import DDBCharacter, { IDDBCharacterDataStub } from "../DDBCharacter";
import DDBActivityFactoryMixin from "../activities/mixins/DDBActivityFactoryMixin";
import DDBSummonsManager from "../companions/DDBSummonsManager";

interface IDDBItemMartialArtsDie {
  diceCount: number | null;
  diceMultiplier: number | null;
  diceString: string | null;
  diceValue: number | null;
  fixedValue: number | null;
}

interface IDDBItemFlags {
  damage: {
    parts: [string | number | null, string | null][];
  };
  classFeatures: string[];
  martialArtsDie: IDDBItemMartialArtsDie;
  maxMediumArmorDex: number;
  magicItemAttackInt: boolean;
}

interface IPerSpell {
  isPerSpell: boolean;
  charges: number | null;
}

interface IActionDataMagicBonus {
  null: number | null | "";
  zero: number;
}

export interface IActionData {
  associatedToolsOrAbilities: string[];
  // "none" = flat attack bonus, no ability contribution
  ability: T5eAbility | "none" | null;
  activation: I5eActivityActivation | null;
  consumption: unknown | null;
  effects: unknown | null;
  range: I5eActivityRange | null;
  target: I5eActivityTarget | null;
  save: I5eActivitySave | null;
  duration: I5eActivityDuration | null;
  attack: unknown | null;
  magicBonus: IActionDataMagicBonus;
  isFlat: boolean;
  extraAttackBonus: string;
  meleeAttack: boolean;
  spellAttack: boolean;
  consumptionValue: number | null;
  rangedAttack?: boolean;
  consumptionTargets?: I5eConsumptionTarget[];
  uses?: I5eSystemLimitedUses;
}

interface IDDBItem {
  ddbCharacter: DDBCharacter;
  ddbItem: IDDBInventoryItem;
  isCompendium?: boolean;
  enricher?: DDBItemEnricher | null;
  spellCompendium?: any;
  notifier?: NotifierV1 | null;
}

export default class DDBItem extends DDBActivityFactoryMixin<T5eInventoryTypes> {

  static CLOTHING_ITEMS = DICTIONARY.equipment.CLOTHING_ITEMS;
  static EQUIPMENT_TRINKET = DICTIONARY.equipment.EQUIPMENT_TRINKET;
  static LOOT_ITEM = DICTIONARY.equipment.LOOT_ITEM;
  static LOOT_TYPES = DICTIONARY.equipment.LOOT_TYPES;
  static NON_CONTAINERS = DICTIONARY.equipment.NON_CONTAINERS;
  static CONSUMABLE_WONDROUS_ITEMS = DICTIONARY.equipment.CONSUMABLE_WONDROUS_ITEMS;
  static CONSUMABLE_TRINKETS = DICTIONARY.equipment.CONSUMABLE_TRINKETS;
  static SPENT_TRINKETS = DICTIONARY.equipment.SPENT_TRINKETS;
  static POTIONS = DICTIONARY.equipment.POTIONS;
  static VIAL_GEAR = DICTIONARY.equipment.VIAL_GEAR;
  static AMMUNITION = DICTIONARY.equipment.AMMUNITION;

  /** The rolled item's own magical bonus; activity formulas resolve it live, enchantments included. */
  static MAGICAL_BONUS_REF = "@item.magicalBonus";

  /** Alternation of the six ability long names, for the save-parsing regexes. */
  static SAVE_ABILITY_NAMES = DDBDescriptions.SAVE_ABILITY_NAMES;

  /**
   * Map long ability names captured from a description to system keys, dropping
   * anything that is not one of the six abilities. `save.ability` is a choice
   * list, so "Strength or Dexterity saving throw" legitimately yields two.
   */
  static saveAbilityKeys(...names: (string | undefined)[]): string[] {
    return DDBDescriptions.saveAbilityKeys(...names);
  }

  declare data: I5eInventoryItem;
  ddbItem: IDDBInventoryItem;
  /** Restricted damage modifiers whose restriction names a save; see `#foldRestrictedSaveAttacks`. */
  #restrictedSaveAttacks: { name: string; restriction: string; damage: I5eDamagePart }[] = [];
  /** "Restriction:" attacks for modifiers whose restriction is no condition; see `#dropUnconditionalRestrictions`. */
  #unconditionalRestrictions: string[] = [];
  /** Restricted damage modifiers that trigger on a natural 20; see `#addNaturalTwentyDamage`. */
  #naturalTwentyDamage: { name: string; damage: I5eDamagePart; namesSave: boolean }[] = [];
  // never populated for items; activity generation guards its reads
  rawCharacter: I5ePCData | null = null;
  raw: IDDBCharacterDataStub;
  declare ddbDefinition: IDDBItemDefinition;
  isMuncher: boolean;
  isAction = false;
  legacy: boolean;
  is2014: boolean;
  is2024: boolean;
  originalName: string;
  /** DDB's own item name: `originalName` is the custom name on a renamed character item. */
  ddbName: string;
  /** DDB's own item name as DDB spells it (`ddbName` is normalised), for matching DDB's other names. */
  rawDDBName: string;
  name: string;
  parsingType: string | null;
  overrides: {
    ddbType: string | null;
    armorType: TEquipmentTypes | null;
    name: string | null;
    custom: boolean;
    earlyProperties: Set<string>;
  };
  isContainer: boolean;
  isContainerTag: boolean;
  isOuterwearTag: boolean;
  isClothingTag: boolean;
  isTashasInstalled: boolean;
  isTattoo: boolean;
  tattooType: boolean;
  isSpellwrought: boolean;
  isMealTag: boolean;
  isConsumable: boolean;
  isPotion: boolean;
  magicChargeType: string;
  itemTagTypes: string[];
  systemType: {
    value: string | null;
    subtype: string | null;
    baseItem: string | null;
  };
  addAutomationEffects: boolean;
  updateExisting: boolean;
  removeWeaponMasteryDescription: boolean;
  versatileDamage: I5eDamagePart | null;
  addMagical: boolean;
  characterEffectAbilities: I5eAbilities;
  ddbCharacter: DDBCharacter;
  characterProficiencies: IDDBPCDnDBeyondProficiencyFlags[];
  actionData: IActionData;
  // memoised by the multiSaveSections getter; [] means "single save, do not reshape"
  #multiSaveSections?: { slice: ISectionSlice; save: IParsedSave }[];
  // the cast activities built from DDB's item spells, as opposed to an enricher's own casts
  #itemSpellCastIds: string[] = [];

  /** Casts of item spells missing from the spells compendium, which become utilities after the enricher's cleanup. */
  #missingSpellCastIds: string[] = [];

  /** Whether this build's item spells were read from the description rather than shipped by DDB. */
  #descriptionSpellsAdded = false;

  /** Whether the per-spell casts leave the item's own charge pool in place (see #basicMagicItem). */
  #keepChargePool = false;

  /** The max of a character import's pool read from the text, or null (see _generateUses). */
  #textUsesMax: string | null = null;

  /** Activities built while the item had no uses, revisited once the enricher's override is in. */
  _activitiesAwaitingUses = new Set<string>();
  perSpell: IPerSpell;
  damageParts: I5eDamagePart[];
  healingParts: I5eDamagePart[];
  spellCompendium: CompendiumCollection<"Item"> | null;
  activityOptions: IDDBItemActivityBuild;
  // assigned by #generateItemFlags() in the constructor
  flags!: IDDBItemFlags;
  infusionItemMap: IDDBInfusionItem | undefined;
  infusionDetail: IDDBInfusionDefinition | null | undefined;
  declare documentType: T5eInventoryTypes;

  constructor({ ddbCharacter, ddbItem, isCompendium = false, enricher = null, spellCompendium = null, notifier = null }: IDDBItem) {
    if (!ddbCharacter || !ddbItem) {
      logger.error("DDBCharacter and DDBItem are required to create DDBItem");
      throw new Error("DDBCharacter and DDBItem are required to create DDBItem");
    }
    if (!ddbCharacter.source) {
      logger.error("DDBCharacter source data must be loaded before creating DDBItem");
      throw new Error("DDBCharacter source data must be loaded before creating DDBItem");
    }
    const addEffects = isCompendium
      ? utils.getSetting<boolean>("munching-policy-add-midi-effects")
      : utils.getSetting<boolean>("character-update-policy-add-midi-effects");

    super({
      enricher,
      activityGenerator: DDBItemActivity,
      notifier,
      useMidiAutomations: addEffects,
      usesOnActivity: false,
    });

    this.notifier = notifier;
    this.ddbCharacter = ddbCharacter as DDBCharacter;
    this.ddbData = ddbCharacter.source.ddb;
    this.ddbItem = ddbItem;
    this.ddbDefinition = ddbItem.definition;
    this.data = {} as any;
    if (!this.ddbDefinition.description && !this.ddbDefinition.snippet) this.ddbDefinition.description = "";
    this.raw = ddbCharacter.raw;
    this.isMuncher = isCompendium;
    foundry.utils.setProperty(this.ddbItem, "isCompendiumItem", isCompendium);
    foundry.utils.setProperty(this.ddbItem, "isMuncher", isCompendium);

    this.legacy = this.ddbDefinition.isLegacy;
    // DDB lists some 2014 printings under a 2024 book as well (legacy Net 38, legacy Defender
    // Greatsword 4618); a legacy definition with any 2014 source is the 2014 version, and must
    // stay distinct from the separate 2024 definition of the same name
    this.is2014 = DDBSources.homebrewIs2014(this.ddbDefinition) ?? (this.legacy
      ? this.ddbDefinition.sources.some((s) => DDBSources.is2014Source(s))
      : this.ddbDefinition.sources.every((s) => DDBSources.is2014Source(s)));
    this.is2024 = !this.is2014;

    this.originalName = utils.nameString(ddbItem.definition.name);
    this.rawDDBName = ddbItem.definition.ddbName ?? ddbItem.definition.name;
    this.ddbName = utils.nameString(this.rawDDBName);
    this.name = DDBDataUtils.getName(this.ddbData, ddbItem, this.raw?.character);
    this.#generateItemFlags();

    // this.documentType is initialised to null by the mixin constructor
    this.parsingType = null;

    this.overrides = {
      ddbType: null,
      armorType: null,
      name: null,
      custom: false,
      earlyProperties: new Set(),
    };

    this.characterProficiencies = foundry.utils.getProperty(this.raw?.character, "flags.ddbimporter.dndbeyond.proficienciesIncludingEffects") as IDDBPCDnDBeyondProficiencyFlags[]
      ?? [];
    this.characterEffectAbilities = foundry.utils.getProperty(this.raw?.character, "flags.ddbimporter.dndbeyond.effectAbilities") as I5eAbilities;

    this.isContainer = this.ddbDefinition.isContainer && !DDBItem.NON_CONTAINERS.includes(this.rawDDBName);
    this.isContainerTag = this.ddbDefinition.tags.includes("Container");
    this.isOuterwearTag = this.ddbDefinition.tags.includes("Outerwear")
      || this.ddbDefinition.tags.includes("Footwear");
    this.isClothingTag = this.isOuterwearTag || this.ddbDefinition.tags.includes("Clothing");
    this.isTashasInstalled = game.modules.get("dnd-tashas-cauldron")?.active ?? false;
    this.isTattoo = this.ddbName.toLowerCase().includes("tattoo");
    this.tattooType = this.isTashasInstalled && this.isTattoo;
    this.isSpellwrought = this.ddbName.toLowerCase().includes("spellwrought");
    this.isMealTag = this.ddbDefinition.tags.includes("Meal")
      || this.ddbDefinition.tags.includes("magical meal")
      || this.ddbDefinition.tags.includes("Food")
      || this.ddbName.startsWith("Magnetite Curry");
    this.isConsumable = DDBItem.CONSUMABLE_TRINKETS.includes(this.ddbName)
      || DDBItem.CONSUMABLE_TRINKETS.some((t) => this.ddbName.startsWith(t))
      || DDBItem.CONSUMABLE_WONDROUS_ITEMS.includes(this.ddbName)
      || DDBItem.CONSUMABLE_WONDROUS_ITEMS.some((t) => this.ddbName.startsWith(t));
    this.isPotion = this.ddbDefinition.tags.includes("Potion")
      || DDBItem.POTIONS.includes(this.ddbName);
    // this.ddbDefinition.isConsumable; // this adds too many

    // if the item is x per spell
    this.perSpell = this.parsePerSpellMagicItem(this.ddbItem.limitedUse?.resetTypeDescription ?? "");

    this.magicChargeType = this.perSpell.isPerSpell
      ? MagicItemMaker.MAGICITEMS.CHARGE_TYPE_PER_SPELL
      : MagicItemMaker.MAGICITEMS.CHARGE_TYPE_WHOLE_ITEM;

    this.itemTagTypes = this.ddbDefinition.type && this.ddbDefinition.tags && Array.isArray(this.ddbDefinition.tags)
      ? [this.ddbDefinition.type.toLowerCase(), ...this.ddbDefinition.tags.map((t) => t.toLowerCase())]
      : this.ddbDefinition.type
        ? [this.ddbDefinition.type.toLowerCase()]
        : this.ddbDefinition.tags && Array.isArray(this.ddbDefinition.tags)
          ? this.ddbDefinition.tags.map((t) => t.toLowerCase())
          : [];

    this.systemType = {
      value: null,
      subtype: null,
      baseItem: null,
    };

    this.addAutomationEffects = this.isMuncher
      ? utils.getSetting<boolean>("munching-policy-add-midi-effects")
      : utils.getSetting<boolean>("character-update-policy-add-midi-effects");

    this.updateExisting = this.isMuncher
      ? utils.getSetting<boolean>("munching-policy-update-existing")
      : false;
    this.removeWeaponMasteryDescription = this.is2014
      || utils.getSetting<boolean>("munching-policy-remove-weapon-mastery-description");
    this._init();

    this.#determineType();

    this.actionData = {
      associatedToolsOrAbilities: [],
      ability: null,
      activation: null,
      consumption: null,
      effects: null,
      range: null,
      target: null,
      save: null,
      duration: null,
      attack: null,
      magicBonus: {
        null: null,
        zero: 0,
      },
      isFlat: false,
      extraAttackBonus: "",
      meleeAttack: true,
      spellAttack: false,
      consumptionValue: null,
    };

    this.activityOptions = {};

    this.damageParts = [];
    this.healingParts = [];
    this.versatileDamage = null;
    this.addMagical = false;

    this.enricher = enricher ?? new DDBItemEnricher({ activityGenerator: DDBItemActivity, notifier: this.notifier });
    this.spellCompendium = spellCompendium ?? CompendiumHelper.getCompendiumType("spells", false);

  }

  static async prepareSpellCompendiumIndex() {
    DDBItem.#descriptionSpellIndexCache = new WeakMap();
    await CompendiumHelper.loadCompendiumIndex("spells", {
      fields: ["name", "flags.ddbimporter.id", "flags.ddbimporter.definitionId", "flags.ddbimporter.isLegacy", "flags.ddbimporter.originalName", "system.source.rules", "system.level"],
    });
  }

  _init() {
    logger.debug(`Generating Item ${this.ddbDefinition.name}`);
  }

  async #generateDataStub() {
    if (this.enricher.documentStub?.documentType) this.documentType = this.enricher.documentStub.documentType as T5eInventoryTypes;
    // mergeObject mutates this.systemType in place (inplace defaults to true)
    if (this.enricher.documentStub?.systemType) foundry.utils.mergeObject(this.systemType, this.enricher.documentStub.systemType);
    if (this.enricher.documentStub?.parsingType) this.parsingType = this.enricher.documentStub.parsingType;

    if (!this.documentType) {
      logger.error(`Document type must be set: ${this.ddbDefinition.name}`, {
        this: this,
      });
      throw Error("Document type must be set", {
        cause: this,
      });
    }

    this.data = {
      _id: foundry.utils.randomID(),
      name: this.name,
      type: this.documentType as T5eInventoryTypes,
      effects: [],
      system: SystemHelpers.getTemplate(this.documentType),
      flags: {
        ddbimporter: {
          originalName: this.originalName,
          version: CONFIG.DDBI.version,
          dndbeyond: {
            type: this.ddbDefinition.type ?? undefined,
          },
          is2014: this.is2014,
          is2024: !this.is2014,
          legacy: this.legacy,
        },
      },
    };

    if (this.enricher.documentStub?.copySRD) {
      const srdDoc = await fromUuid(this.enricher.documentStub.copySRD.uuid);
      if (srdDoc) {
        const systemData = (srdDoc.toObject() as I5eInventoryItem).system;
        systemData.source.book = "";
        systemData.source.license = "";
        this.data.system = systemData;
      } else {
        logger.warn(`Unable to load SRD document ${this.enricher.documentStub.copySRD.uuid} for ${this.ddbDefinition.name}`);
      }
    }

    if (this.enricher.documentStub?.replaceDefaultActivity) {
      if ("activities" in this.data.system) {
        this.data.system.activities = {};
      } else {
        logger.error(`Unable to replace default activity for ${this.ddbDefinition.name} as no activities property found`);
      }
    }

    // Spells will still have activation/duration/range/target,
    // weapons will still have range & damage (1 base part & 1 versatile part),
    // and all items will still have limited uses (but no consumption)

    if (foundry.utils.hasProperty(this.data, "system.type.value")) {
      this.data.system.type.value = this.systemType.value ?? "";
      // a poison's contact, ingested, inhaled or injury
      if (this.systemType.subtype) foundry.utils.setProperty(this.data, "system.type.subtype", this.systemType.subtype);
    } else if (this.systemType.value) {
      logger.error(`Unable to set type ${this.systemType.value} for ${this.ddbDefinition.name}`, {
        this: this,
      });
    }
    this.data.system.identified = true;

    const legacyName = utils.getSetting<boolean>("munching-policy-legacy-postfix");
    if (this.isMuncher && legacyName && this.legacy) {
      this.data.name += " (Legacy)";
    }

    for (const value of Array.from(this.overrides.earlyProperties)) {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, value);
    }

    this.#addExtraDDBFlags();
    this.#enrichFlags();
  }

  /**
   * The text an item's activity duration is read from. A weapon's description ends with its
   * mastery property ("Vex ... before the end of your next turn"), which is no duration of the
   * attack, so that part is left out.
   */
  static durationText(description: string, documentType: string | null | undefined): string {
    if (documentType !== "weapon") return description;
    // most DDB weapons wrap the mastery text in a container of its own
    const container = /<div\b[^>]*\bmastery-container\b[^>]*>[\s\S]*?<\/div>/i;
    if (container.test(description)) return description.replace(container, "");
    // otherwise the heading ends its paragraph ("... a feature that lets you use it.") and the
    // property follows in the next one, or the heading shares its paragraph with the property
    const ownParagraph = /This weapon has the following mastery property\.(?:[^<]*?use it\.)?\s*<\/p>\s*<p[^>]*>[\s\S]*?<\/p>/i;
    if (ownParagraph.test(description)) return description.replace(ownParagraph, "");
    // several properties: the heading's paragraph, then each following paragraph that opens with a
    // property label ("<strong>Vex.</strong> ...")
    const pluralHeading = /This weapon has the following mastery properties\.(?:[^<]*?use (?:it|them)\.)?\s*<\/p>/i;
    const headingMatch = description.match(pluralHeading);
    if (headingMatch?.index !== undefined) {
      let rest = description.slice(headingMatch.index + headingMatch[0].length);
      // a mastery name is one word ("Vex", "Strong-Draw"), its full stop inside or after the tags;
      // a titled magic feature ("Radiant Burst.") is kept
      const label = /^\s*<p[^>]*>\s*(?:<(?:strong|em)>\s*)+[A-Z][\w-]*\s*(?:<\/(?:strong|em)>\s*)*\.[\s\S]*?<\/p>/;
      for (let i = 0; i < 3 && label.test(rest); i++) rest = rest.replace(label, "");
      return description.slice(0, headingMatch.index) + rest;
    }
    const sharedParagraph = /This weapon has the following mastery propert(?:y|ies)[\s\S]*?<\/p>/i;
    if (sharedParagraph.test(description)) return description.replace(sharedParagraph, "");
    return description.split(/This weapon has the following mastery propert(?:y|ies)/i)[0];
  }

  #getActivityDuration(): I5eActivityDuration {
    const duration: I5eActivityDuration = {
      value: null,
      units: "",
      special: "",
    };

    const durationArray: { foundryUnit: TDurationUnit; descriptionMatches: string[] }[] = [
      { foundryUnit: "day", descriptionMatches: ["day", "days"] },
      { foundryUnit: "hour", descriptionMatches: ["hour", "hours"] },
      { foundryUnit: "inst", descriptionMatches: ["instant", "instantaneous"] },
      { foundryUnit: "minute", descriptionMatches: ["minute", "minutes"] },
      { foundryUnit: "month", descriptionMatches: ["month", "months"] },
      { foundryUnit: "perm", descriptionMatches: ["permanent"] },
      { foundryUnit: "round", descriptionMatches: ["round", "rounds"] },
      // { foundryUnit: "spec", descriptionMatches: [null] },
      { foundryUnit: "turn", descriptionMatches: ["turn", "turns"] },
      { foundryUnit: "year", descriptionMatches: ["year", "years"] },
    ];
    // attempt to parse duration
    const descriptionUnits = durationArray.map((unit) => unit.descriptionMatches).flat().join("|");
    const match = DDBItem.firstDurationMatch(
      DDBItem.durationText(this.ddbDefinition.description ?? "", this.documentType),
      descriptionUnits,
    );
    const durationUnit = match ? durationArray.find((entry) => entry.descriptionMatches.includes(match.unit)) : undefined;
    if (match && durationUnit) {
      duration.units = durationUnit.foundryUnit;
      duration.value = match.value;
    }
    return duration;
  }

  /**
   * Whether a weapon type is one another weapon's proficiency covers ("any creature proficient with
   * the javelin is also proficient with this weapon", the Boomerang) and the character has that
   * proficiency; dnd5e cannot see it, as it keys proficiency by category and base item.
   */
  static coveredByOtherProficiency(
    dictionaryWeapon: { proficientAs?: string } | undefined,
    proficiencies: { name: string }[] | undefined,
  ): boolean {
    const proficientAs = dictionaryWeapon?.proficientAs?.toLowerCase();
    if (!proficientAs) return false;
    return (proficiencies ?? []).some((proficiency) => proficiency.name.toLowerCase() === proficientAs);
  }

  /**
   * The first duration a description gives: a whole unit word ("daylight", "turned" and
   * "instantly" are none), not a rate or a recurrence ("once per day", "3 times a day", "60 feet
   * per round", "for each hour", "every 10 minutes", "twice in 24 hours") or a requirement ("for 24
   * consecutive hours"), and a month or year only with its count ("After one year" in a weapon's
   * lore is none), so those are skipped for the next match. "For the next hour", "for a minute" or
   * "lasts an hour" is one of the unit; another uncounted unit ("each hour" aside, "within an hour")
   * reads as the unit with no value. An uncounted "turn" is a duration only after a word like "your",
   * "next", "following" or a possessive ("the target's turn"); otherwise it is the verb ("your hands
   * turn into claws", "a creature that turns invisible"). Time a thing takes or needs ("must spend
   * 80 hours studying it", "it takes 1d4 days", "boil it for 10 minutes or longer"), with any other
   * time in that sentence ("48 hours over a period of 6 days") but a "for" one ("after spending 1
   * minute applying it, you gain resistance for 1 hour"), a window ("immune to it for 24 hours",
   * "within the span of 10 days", "can't again until 7 days have passed") and how long food
   * sustains ("sustain four creatures for one day") are not durations either.
   */
  static firstDurationMatch(text: string, units: string): { value: string; unit: string } | null {
    const expression = new RegExp(`(\\d*)(?:\\s)(${units})\\b`, "g");
    const counted = /^(?:months?|years?)$/;
    // the end of a sentence giving time a thing takes, whose other times are part of that need
    let skipUntil = -1;
    for (const match of text.matchAll(expression)) {
      const before = text.slice(0, match.index);
      if (match.index < skipUntil && !(/\bfor(?:\s+(?:the\s+next|an?|one))?\s*$/i).test(before)) continue;
      if (!match[1] && (/^turns?$/).test(match[2])
        && !(/(?:\b(?:your|its|their|his|her|my|our|the|next|following|current|same|each|every|whose|a|one)|\w['’]s?)\s*$/i).test(before)
        && !(match[2] === "turn" && (/\b(?:this|that)\s*$/i).test(before))) {
        continue;
      }
      const after = text.slice(match.index + match[0].length);
      if ((/^\s*or\s+(?:longer|more)\b/i).test(after)) continue;
      // a reuse wait ("can't do so again until 7 days have passed"), not a lasting effect ("is
      // weakened until 2d6 + 6 days have passed")
      if ((/^\s*have\s+(?:passed|elapsed)\b/i).test(after) && (/\b(?:again|can['’]?t|cannot)\b[^.]*$/i).test(before)) continue;
      if ((/\bimmune\s+to\s+(?:it|this|that)\b[^.]*?\bfor(?:\s+(?:the\s+next|an?|one))?\s*$/i).test(before)) continue;
      if ((/\bsustains?\s+(?:\S+\s+){0,2}for(?:\s+(?:an?|one))?\s*$/i).test(before)) continue;
      // "24 consecutive hours" or "7 consecutive days" is a requirement to meet, unless something
      // lasts for them ("the ward lasts for 3 consecutive rounds")
      if ((/\bconsecutive\s*$/i).test(before)) {
        const lasting = before.match(/\blasts?\s+(?:for\s+)?(\d+)\s+consecutive\s*$/i);
        if (lasting) return { value: lasting[1], unit: match[2] };
        continue;
      }
      if (!match[1] && counted.test(match[2])) continue;
      // a recurrence, with any rolled count ("every 1d4 hours") taken off first
      const lead = match[1] ? before.replace(/(?:\d*d\d+\s*[+-]\s*|\d*d|\d+\s*[+-]\s*)$/i, "") : before;
      if ((/\b(?:per|each|every)\s*$/i).test(lead)) continue;
      if ((/\b(?:spends?|spending|takes?|taking)\s*$/i).test(lead)) {
        const end = text.indexOf(".", match.index);
        skipUntil = end === -1 ? text.length : end;
        continue;
      }
      if ((/\bspan\s+of\s*$/i).test(lead)) continue;
      // a frequency ("once a day", "3 times a day", "twice an hour") is a rate too, and so is the
      // window one is counted over ("activated twice in 24 hours")
      if ((/\b(?:once|twice|thrice|(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|several|many|multiple) times)\s+(?:(?:during\s+)?an?|in|within)\s*$/i).test(lead)) continue;
      // a rolled duration ("for 1d12 hours", "1d6 + 1 days") keeps its unit but no count: the
      // digits are the die or the modifier
      if (match[1] && (/(?:\dd\s*|[+-]\s*)$/i).test(before)) return { value: "", unit: match[2] };
      if (!match[1] && (/\b(?:for|lasts?|lasting)\s+(?:the\s+next|an?|one)\s*$/i).test(before)) return { value: "1", unit: match[2] };
      return { value: match[1], unit: match[2] };
    }
    return null;
  }

  /**
   * Read a save out of an item's rules text, or null when it names none.
   *
   * The ability is matched by name rather than captured with a wildcard: a
   * wildcard would swallow the "DC 15 " prefix of the usual phrasing and read
   * part of it as the ability, and a lazy match could reach across a sentence
   * and pair a DC with an ability from somewhere else entirely.
   *
   * DDB text writes the roll as both "saving throw" and the "save" shorthand
   * ("must succeed on a DC 15 Constitution save"), so both are accepted.
   *
   * Where an item describes several saves - a magic item with two properties -
   * the explicit-DC form wins, so that the ability and the DC at least come
   * from the same sentence. An item whose two saves both matter needs an
   * enricher that builds each save as its own activity.
   */
  static parseSaveFromDescription(description: string): I5eActivitySave | null {
    const save = {
      ability: [] as string[],
      dc: {
        calculation: "",
        formula: "",
      },
    } satisfies I5eActivitySave;
    let found = false;
    const abilities = DDBItem.SAVE_ABILITY_NAMES;

    // "succeed on a Dexterity saving throw against your spell save DC", and the
    // far more common "succeed on a DC 15 Dexterity saving throw"
    const spellSaveExpression
      = new RegExp(`succeed on an? (?:DC (\\d+) )?(${abilities})(?: or (${abilities}))? sav(?:e|ing throw)( against your spell save DC)?`, "i");
    const spellSaveCheck = description.match(spellSaveExpression);
    if (spellSaveCheck) {
      save.ability = DDBItem.saveAbilityKeys(spellSaveCheck[2], spellSaveCheck[3]);
      if (spellSaveCheck[4]) save.dc.calculation = "spellcasting";
      else if (spellSaveCheck[1]) save.dc.formula = spellSaveCheck[1];
      found = true;
    }

    // any other phrasing carrying an explicit DC: "must make a DC 15 Dexterity saving throw"
    const saveExpression = new RegExp(`DC (\\d+) (${abilities})(?: or (${abilities}))? sav(?:e|ing throw)`, "i");
    const saveCheck = description.match(saveExpression);
    if (saveCheck) {
      save.ability = DDBItem.saveAbilityKeys(saveCheck[2], saveCheck[3]);
      save.dc.formula = `${saveCheck[1]}`;
      save.dc.calculation = "";
      found = true;
    }

    if (found && !save.dc.formula && !save.dc.calculation) {
      const proseDC = DDBItem.parseProseSaveDC(description);
      if (proseDC) save.dc = proseDC;
    }

    return found ? save : null;
  }

  /**
   * A save DC written out as a sum rather than a number: "(DC 10 plus your Proficiency Bonus)" or
   * "DC equals 8 plus your Strength modifier and your Proficiency Bonus". The item-bonus form
   * ("DC = 16 + the axe's bonus") needs the item's bonus, see {@link DDBItem.parseItemBonusSaveDC}.
   */
  static parseProseSaveDC(description: string): { calculation: string; formula: string } | null {
    const text = DDBDescriptions.plainText(description);
    const abilities = DDBItem.SAVE_ABILITY_NAMES;
    const lead = "DC (?:for the save )?(?:equals |is equal to |is |= )?";

    const plus = "(?:plus|\\+|and)";
    const abilityDC = text.match(new RegExp(
      `${lead}8 (?:plus|\\+) your (?:(${abilities}) modifier ${plus} (?:your )?Proficiency Bonus|Proficiency Bonus ${plus} (?:your )?(${abilities}) modifier)`,
      "i",
    ));
    if (abilityDC) {
      const [ability] = DDBItem.saveAbilityKeys(abilityDC[1] ?? abilityDC[2]);
      if (ability) return { calculation: ability, formula: "" };
    }

    // a further term after the bonus is one this cannot resolve, such as the ability used for the attack
    const profDC = text.match(new RegExp(`${lead}(\\d+) (?:plus|\\+) your Proficiency Bonus(?! ${plus})`, "i"));
    if (profDC) return { calculation: "", formula: `${profDC[1]} + @prof` };

    return null;
  }

  static RESTRICTION_NAMES_SAVE = /\bsav(?:e|ing)\b/i;

  /**
   * A restriction that is the natural 20 or critical hit of the weapon's own attack roll ("When you
   * roll a 20 on an attack roll", "on attack roll of 20", "When you score a critical hit", "On
   * critical hit"). Only restrictions that open with the trigger match: "When you use a starlit
   * arrow and roll a 20", "after a roll of 20" or "on Crit vs. Undead" add a further condition.
   */
  static NATURAL_TWENTY_RESTRICTION = /^\s*(?:(?:when|if) you roll a 20\b|on (?:a |an )?(?:attack )?roll of (?:a )?20\b|20 on (?:the |an |your )?attack roll\b|(?:when|if) you score a critical hit\b|on (?:a )?critical hit\b)/i;

  /** The name of a roll of 20's damage activity, after the "Restriction: " prefix. */
  static NATURAL_TWENTY_LABEL = "20 on an attack roll";

  /**
   * The NATURAL_TWENTY_RESTRICTION wordings that name a critical hit rather than a roll of 20.
   * The attack's critical bonus is exactly that, so these fold whatever the
   * natural-twenty-damage-as-critical setting says; the roll-of-20 wordings only fold with it on,
   * as dnd5e cannot gate damage on a natural 20 and the bonus also rolls on expanded critical
   * ranges and automatic critical hits.
   */
  static CRITICAL_HIT_RESTRICTION = /^\s*(?:(?:when|if) you score a critical hit\b|on (?:a )?critical hit\b)/i;

  /**
   * A restriction that states no condition at all ("additional on hit", "On hit"): DDB wrote the
   * modifier's trigger into the field, so the dice are part of every hit (Voltedge, Theropod Jaw).
   */
  static UNCONDITIONAL_RESTRICTION = /^\s*(?:additional\s+)?on\s+(?:a\s+)?hit\.?\s*$/i;

  /**
   * A restriction for extra critical hit damage against a kind of creature ("on Crit vs. Undead
   * when blade lodged", "Extra critical hit damage against giants"): the group is captured.
   */
  static CRIT_SUBSET_RESTRICTION = /\bcrit(?:ical hit)?\b.*?\b(?:vs\.?|against)\s+(?:an?\s+)?([a-z][a-z -]*?)(?=\s+when\b|\s+with\b|[.,;:]|$)/i;

  /** A restriction for damage the wielder takes, or an area, rather than a weapon hit ("straight line" is a charge). */
  static SELF_OR_AREA_RESTRICTION = /\bto self\b|\byou take\b|\btaken by you\b|(?<!straight )\bline\b|\bcone\b|\bcube\b|\bsphere\b|\bemanation\b|\bradius\b|\bin the area\b|\beach (?:other )?creatures? (?:of your choice )?(?:in|within)\b/i;

  /** A save the restriction names. */
  static RESTRICTION_SAVE = /\bsav(?:e|ing throw)\b/i;

  /**
   * A restriction's save that only decides a condition the hit imposes ("save or become restrained",
   * "Fail: Poisoned 1 min", "Fail: Speed 0"), so the extra damage is still the hit's; a condition the
   * save is named for ("if failed Grappled save") is not one.
   */
  static CONDITION_ONLY_SAVE = /\b(?:or|fail(?:ure)?:?|on (?:a )?failure,?|if failed,?)\s+(?:(?:the )?target\s+)?(?:be(?:come)?s?\s+|is\s+)?(?:knocked\s+)?(?:restrained|poisoned|frightened|prone|grappled|stunned|blinded|deafened|paralyzed|charmed|incapacitated)\b(?!\s+save)|\bspeed (?:reduced|becomes|0)\b|\bfail:\s*speed\b|\bor have its speed\b/i;

  /**
   * A restriction's save that decides the damage ("half damage on a success", "or take 1d8", "to avoid
   * damage", "DC 15 unless the target is Deafened"), not a condition's immunity ("or be poisoned unless
   * immune to poison").
   */
  static SAVE_DECIDES_DAMAGE = /\bhalf\b|\bunless\b(?![^.;]*\bimmune\b)|\bavoid damage\b|\bfull damage\b|\bor take\b|\bon a fail(?:ed save|ure)?,? [^.;]{0,30}\btakes?\b|\btakes? [^.;]{0,40}\b(?:damage|dmg) on a fail/i;

  /**
   * Text before an extra amount that makes it a save's damage ("On a failed save, a creature takes 4d8
   * fire damage, plus an extra 2d8"; "must succeed on a saving throw or take an extra 2d8") or an area's.
   */
  static SAVE_OR_AREA_DAMAGE = /\b(?:failed|successful) save\b|\bon a (?:fail(?:ure|ed)?|success)\b|\bsav(?:e|ing throw) or take\b|\beach creature (?:in|within)\b/i;

  /** Whether a restriction names damage that is not the weapon's hit: to the wielder, in an area, or decided by a save. */
  static restrictionIsNotAHit(restriction: string | null | undefined): boolean {
    const text = restriction ?? "";
    if (DDBItem.SELF_OR_AREA_RESTRICTION.test(text)) return true;
    // a save named by its DC alone ("DC 17 Constitution for Half Damage", "Success: Half damage", "Half
    // damage on success"), not
    // healing from the damage ("gain half damage as Temp HP")
    if ((/\bfor half\b|\bsuccess\w*:?\s+half damage\b|\bhalf damage on (?:a )?success\b/i).test(text)) return true;
    if (!DDBItem.RESTRICTION_SAVE.test(text)) return false;
    return !DDBItem.CONDITION_ONLY_SAVE.test(text) || DDBItem.SAVE_DECIDES_DAMAGE.test(text);
  }

  /**
   * Whether a "Restriction:" attack also rolls the weapon's own damage: the text says a hit "takes",
   * "deals" or does "plus an extra" amount, and one sentence names this modifier's amount after "extra"
   * ("takes an extra 1d8 Force damage, or an extra 4d8 against a Giant"; "this extra damage increases to
   * 2d6"; a flat "an extra 2 fire damage"), or its die for each step of a scaling extra ("an extra 1d4
   * for each size larger, to a maximum of 3d4" gives the 2d4 tier). A sentence that names damage types
   * must name one of the modifier's ("fire or lightning damage"; "cold iron" is no damage type). A
   * restriction for damage to the wielder, an area or a save that decides the damage
   * (`restrictionIsNotAHit`) rolls its own damage alone, as does damage named only outside such a
   * sentence ("Replaces d8").
   */
  static restrictionIncludesBase(
    description: string | null | undefined,
    damagePart: string,
    { restriction = "", damageTypes = [] }: { restriction?: string | null; damageTypes?: string[] } = {},
  ): boolean {
    if (DDBItem.restrictionIsNotAHit(restriction)) return false;
    const text = DDBItem.#restrictionText(description);
    if (!(/\b(?:takes?|taking|deals?|dealing|plus) an extra\b/i).test(text)) return false;

    const amount = DDBItem.#compactFormula(damagePart);
    const escaped = amount.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // the whole expression ("2" is not the end of "1d4+2"), and a flat amount must be the damage, not
    // any number in the sentence ("an extra 1-minute")
    const whole = (pattern: string) => `(?<![\\w+-])${pattern}(?![\\w]|[+-]\\d)`;
    const amountPattern = new RegExp((/d/i).test(amount)
      ? whole(escaped)
      : `${whole(escaped)}\\s+(?:[a-z]+\\s+)?damage\\b`, "i");
    // a die named per step of a scale ("an extra 1d4 for each size larger, to a maximum of 3d4"), not
    // a once-per-turn limit
    const perStepDie = amount.match(/^\d+d(\d+)$/i)?.[1];
    const perStepPattern = perStepDie === undefined
      ? null
      : new RegExp(`${whole(`1d${perStepDie}`)}[^.]{0,80}?\\b(?:for each|for every|per (?!turn|round|day|rest|short|long|minute|hour))\\b|\\bmaximum of \\d+d${perStepDie}\\b`, "i");
    const allTypes = DICTIONARY.actions.damageType
      .map((type) => type.name)
      .filter((name): name is string => typeof name === "string" && name !== "");
    // a subType that is no damage type ("melee-attacks") names nothing to match
    const ownTypes = damageTypes.map((type) => type.toLowerCase()).filter((type) => allTypes.includes(type));
    // a restriction offering a choice of types ("Cold or Fire your choice") switches the text's own type
    const restrictionTypes = allTypes.filter((type) => new RegExp(`\\b${type}\\b`, "i").test(restriction ?? ""));
    const restrictionNamesOwn = restrictionTypes.length > 1 && ownTypes.some((type) => restrictionTypes.includes(type));
    const typeWord = `(?:\\d+d\\d+(?:[+-]\\d+)?\\s+)?(?:${allTypes.join("|")})`;
    // types named as damage: "fire damage", "fire or lightning damage", "acid, cold, or fire damage",
    // "1d6 Cold or 1d6 Fire damage"
    const typeList = new RegExp(`\\b(?:${typeWord})\\b(?:\\s*,\\s*(?:or\\s+|and\\s+)?(?:${typeWord})\\b|\\s+(?:or|and)\\s+(?:${typeWord})\\b)*\\s+damage\\b`, "gi");

    // a block ends a sentence, and so does a stop before a capital, so "5 ft. of it" and "vs. undead"
    // stay whole
    return text.split(/\s*\n\s*|(?<=[.!?])\s+(?=[A-Z])/).some((sentence) => {
      const named = (sentence.match(typeList) ?? [])
        .flatMap((list) => allTypes.filter((type) => new RegExp(`\\b${type}\\b`, "i").test(list)));
      if (named.length > 0 && ownTypes.length > 0 && !restrictionNamesOwn
        && !named.some((type) => ownTypes.includes(type))) return false;
      // each extra up to the next: one added to a failed save's or an area's damage is not a hit's ("On a
      // failed save, a creature takes 4d8 fire damage, plus an extra 2d8"; "or take an extra 2d6")
      const extras = [...sentence.matchAll(/\bextra\b/gi)].map((match) => match.index);
      return extras.some((start, i) => {
        if (DDBItem.SAVE_OR_AREA_DAMAGE.test(sentence.slice(0, start))) return false;
        const clause = sentence.slice(start, extras[i + 1] ?? sentence.length);
        return amountPattern.test(clause) || (perStepPattern?.test(clause) ?? false);
      });
    });
  }

  /**
   * A description as plain text, one line per block (paragraph, list item, heading, cell): inline markup
   * goes, source line breaks, a soft break (`br`) inside a sentence and HTML spaces are spaces, and
   * formulas lose the spaces round their signs ("1d4 + 2") within a line.
   */
  static #restrictionText(description: string | null | undefined): string {
    const text = (description ?? "")
      .replace(/\s+/g, " ")
      .replace(/&nbsp;|&#160;|&#xa0;|\u00a0/gi, " ")
      // a break after a full stop (closing tags between) or before a bullet still ends the line; a minus
      // before a number ("1d4<br>- 2") is the formula's
      .replace(/([.!?:])\s*(?:<\/[a-z][^>]*>\s*)*<br\b[^>]*>|<br\b[^>]*>(?=\s*(?:[●•*]|&bull;|-(?!\s*\d)))/gi, "$1\n")
      .replace(/<br\b[^>]*>/gi, " ")
      .replace(/<\/?(?:p|div|li|ul|ol|h\d|td|th|tr|table)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/[^\S\n]+/g, " ");
    return DDBItem.#compactFormula(text).replace(/\s*\n\s*/g, "\n").trim();
  }

  /** A formula without the spaces round its signs: "1d4 + 2" is "1d4+2". A line break stays. */
  static #compactFormula(formula: string): string {
    return formula.trim().replace(/(\w)[^\S\n]*([+-])[^\S\n]*(\d)/g, "$1$2$3");
  }

  /**
   * The damage activity name for extra critical hit damage against a kind of creature, "Extra
   * Crit Damage vs Undead"; null when the restriction is not one.
   */
  static critSubsetName(restriction: string): string | null {
    if (DDBItem.RESTRICTION_NAMES_SAVE.test(restriction)) return null;
    const group = DDBItem.CRIT_SUBSET_RESTRICTION.exec(restriction)?.[1]?.trim();
    if (!group) return null;
    return `Extra Crit Damage vs ${group.replace(/\b\w/g, (c) => c.toUpperCase())}`;
  }

  /** The name prefix of the attack activity built for a restricted damage modifier. */
  static RESTRICTION_PREFIX = "Restriction: ";

  /**
   * The prefix those activities are generated under. Activity ids are stubbed from the name, so
   * keeping the old name for generation keeps their ids across re-imports; the activities are
   * renamed straight after (`#renameRestrictionActivities`).
   */
  static RESTRICTION_ID_PREFIX = "Restricted Attack: ";

  /**
   * The save a restricted damage modifier's restriction names, as far as it says:
   * "Backfire - DC 15 CON save", "Dex. Save: DC 16", "DC 13 Dexterity saving throw".
   */
  static restrictionSave(restriction: string): { abilities: string[]; dc: string | null } {
    const abilities = new Set<string>();
    for (const match of restriction.matchAll(/\b(str|dex|con|int|wis|cha)(?:ength|terity|stitution|elligence|dom|risma)?\b/gi)) {
      abilities.add(match[1].toLowerCase());
    }
    const dc = restriction.match(/\bDC:? ?(\d+)/i);
    return { abilities: [...abilities], dc: dc ? dc[1] : null };
  }

  /**
   * The text-driven status effect ("a DC 15 Strength saving throw or have the Prone condition")
   * belongs to the save that imposes it. Without a hint it links to every activity that has no
   * effects of its own, so a weapon's attack applied the condition on every hit (Giant Slayer).
   * When the item has a save, the effect links to its saves only; without one it links as before.
   */
  #linkAutoStatusToSaves(): void {
    if (!("activities" in this.data.system) || !this.data.system.activities) return;
    const activities = Object.values(this.data.system.activities as Record<string, I5eActivity>);
    if (!activities.some((activity) => activity.type === "save")) return;
    for (const effect of this.data.effects ?? []) {
      if (!foundry.utils.getProperty(effect, "flags.ddbimporter.autoStatusEffect")) continue;
      if (foundry.utils.hasProperty(effect, "flags.ddbimporter.activityMatch")
        || foundry.utils.hasProperty(effect, "flags.ddbimporter.activityTypesMatch")) continue;
      foundry.utils.setProperty(effect, "flags.ddbimporter.activityTypesMatch", ["save"]);
    }
  }

  /**
   * An enricher that builds its own effect for the condition the text names (Ball Bearings'
   * "Prone") replaces the text-driven status effect, which would otherwise apply it a second time.
   */
  #dropShadowedAutoStatus(enricherEffects: I5eEffectData[]): void {
    const covered = new Set(enricherEffects.flatMap((effect) => [...(effect.statuses ?? [])].map((status) => `${status}`.toLowerCase())));
    if (covered.size === 0 || !this.data.effects) return;
    this.data.effects = this.data.effects.filter((effect) => {
      if (!foundry.utils.getProperty(effect, "flags.ddbimporter.autoStatusEffect")) return true;
      const statuses = [...(effect.statuses ?? [])].map((status) => `${status}`.toLowerCase());
      return statuses.length === 0 || !statuses.every((status) => covered.has(status));
    });
  }

  /** Removes the "Restriction:" attacks of unconditional modifiers, whose dice the weapon attack rolls. */
  #dropUnconditionalRestrictions(): void {
    if (this.#unconditionalRestrictions.length === 0) return;
    if (!("activities" in this.data.system) || !this.data.system.activities) return;
    const activities = this.data.system.activities as Record<string, I5eActivity>;
    // DDB restrictions carry stray whitespace, which Foundry trims from a live activity's name
    const squash = (name: string): string => name.replace(/\s+/g, " ").trim();
    const names = new Set(this.#unconditionalRestrictions.map(squash));
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "attack" && names.has(squash(activity.name ?? ""))) delete activities[id];
    }
  }

  /**
   * Damage DDB restricts to a natural 20 or critical hit on the weapon's attack roll. That is part
   * of the attack's result, so it is the attack's critical bonus and its "Restriction:" attack is
   * removed, except where a save rolls it:
   * - a save on the item already rolls the same dice (Viper Khopesh's poison save on a 20): the
   *   attack goes and nothing is added;
   * - the restriction names a save and the item has a save rolling damage: the dice belong to that
   *   save, so the attack stays for the save handling to resolve.
   * An enricher that rebuilds the restricted extras itself (addAutoAdditionalActivities false)
   * gets no such attack and handles the dice too. With natural-twenty-damage-as-critical off, only
   * the critical hit wordings reach here (see CRITICAL_HIT_RESTRICTION).
   */
  #addNaturalTwentyDamage(primaryId: string | undefined): void {
    if (this.#naturalTwentyDamage.length === 0 || !this.enricher.addAutoAdditionalActivities) return;
    if (!("activities" in this.data.system) || !this.data.system.activities) return;
    const activities = this.data.system.activities as Record<string, I5eActivity>;
    const saveParts = Object.values(activities)
      .filter((activity) => activity.type === "save")
      .flatMap((activity) => activity.damage?.parts ?? []);
    const rolledBySave = (part: I5eDamagePart): boolean => saveParts.some((save) => (part.number
      ? save.number === part.number && save.denomination === part.denomination
      : Boolean(part.bonus) && save.bonus === part.bonus));
    const handled = this.#naturalTwentyDamage.filter((entry) => !entry.namesSave || saveParts.length === 0 || rolledBySave(entry.damage));

    // DDB restrictions carry stray whitespace, which Foundry trims from a live activity's name
    const squash = (name: string): string => name.replace(/\s+/g, " ").trim();
    const names = new Set(handled.map((entry) => squash(entry.name)));
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "attack" && names.has(squash(activity.name ?? ""))) delete activities[id];
    }

    const primary = primaryId ? activities[primaryId] : undefined;
    if (primary?.type !== "attack") return;
    const formulas = handled
      .map((entry) => entry.damage)
      .filter((part) => !rolledBySave(part))
      .map((part) => {
        const amount = part.number ? `${part.number}d${part.denomination}` : part.bonus;
        const type = [...(part.types ?? [])][0];
        return amount ? `${amount}${type ? `[${type}]` : ""}` : "";
      })
      .filter((formula) => formula !== "");
    if (formulas.length === 0) return;
    const existing = primary.damage?.critical?.bonus;
    foundry.utils.setProperty(primary, "damage.critical.bonus", [existing, ...formulas].filter(Boolean).join(" + "));
  }

  /**
   * The activity name for a restriction, shortened where DDB's wording allows: "if the target is a
   * Construct, an Elemental, or a Giant." becomes "targets a Construct, an Elemental, or a Giant.".
   * The chat flavor keeps DDB's full text.
   */
  static restrictionName(restriction: string): string {
    const shortened = restriction.replace(/^(\s*)(i)f the target is (an?|the)\b/i, (_match, space: string, initial: string, article: string) =>
      `${space}${initial === "I" ? "T" : "t"}argets ${article}`);
    return `${DDBItem.RESTRICTION_PREFIX}${shortened}`;
  }

  /**
   * Gives the restricted-modifier activities their "Restriction:" names, keeping the generated ids.
   * They are attacks, except a roll of 20 kept out of the critical bonus, which is a damage roll.
   * On an ammunition weapon, an attack rolling the extra damage alone adds to a shot the weapon's own
   * attack fired, so it gets `flags.ddbimporter.noAmmunition` and the attackAmmunition hook spends no
   * ammunition for it; one that includes the weapon's damage is the shot and spends it.
   */
  #renameRestrictionActivities(): void {
    if (!("activities" in this.data.system) || !this.data.system.activities) return;
    const properties = "properties" in this.data.system ? this.data.system.properties as Iterable<string> | undefined : undefined;
    const ammunitionWeapon = new Set(properties ?? []).has("amm");
    for (const activity of Object.values(this.data.system.activities as Record<string, I5eActivity>)) {
      if (activity.type !== "attack" && activity.type !== "damage") continue;
      if (!activity.name?.startsWith(DDBItem.RESTRICTION_ID_PREFIX)) continue;
      activity.name = DDBItem.restrictionName(activity.name.slice(DDBItem.RESTRICTION_ID_PREFIX.length));
      if (ammunitionWeapon && activity.type === "attack" && !activity.damage?.includeBase) {
        foundry.utils.setProperty(activity, "flags.ddbimporter.noAmmunition", true);
      }
    }
  }

  /**
   * The extra damage parts no other activity rolls. A part is claimed by an activity rolling the
   * same dice and bonus with a type in common (or no type on either side). A "Restriction:" attack
   * never claims one, as it is built from a separate restricted modifier.
   */
  static unclaimedExtraDamageParts(
    candidates: I5eDamagePart[],
    otherActivities: Partial<I5eActivity>[],
  ): I5eDamagePart[] {
    const types = (part: Partial<I5eDamagePart>): string[] => [...(part.types ?? [])];
    const otherParts = otherActivities
      .filter((activity) => !(activity.name ?? "").startsWith(DDBItem.RESTRICTION_PREFIX))
      .flatMap((activity) => ("damage" in activity ? activity.damage?.parts : undefined) ?? []);
    const claimed = (part: I5eDamagePart): boolean => otherParts.some((other) => {
      if (other.number !== part.number || other.denomination !== part.denomination) return false;
      // a save's "1d4 + 2" is its own damage, not the weapon's extra 1d4 (Thornpiercer)
      if ((other.bonus ?? "") !== (part.bonus ?? "")) return false;
      const otherTypes = types(other);
      const partTypes = types(part);
      return otherTypes.length === 0 || partTypes.length === 0 || partTypes.some((type) => otherTypes.includes(type));
    });
    return candidates.filter((part) => !claimed(part));
  }

  /**
   * DDB's unrestricted damage modifiers are a weapon's extra damage on a hit, which the primary
   * attack carries. The attack leaves them off when the text names a save, because they can be the
   * save's own damage (Dagger of Venom) or a charged strike's (Power Strike). Once every activity
   * is built, the extras no other activity on the item rolls go back on the attack: Basilisk
   * Dagger's 1d4 poison beside its petrifying save. An enricher that sets the attack's damage parts
   * owns them.
   */
  #addUnclaimedSaveWeaponDamage(primaryId: string | undefined): void {
    if (!primaryId || !this.actionData.save || this.isFirearm) return;
    if (!["weapon", "staff"].includes(this.parsingType ?? "")) return;
    const enricherData = this.enricher.activity?.data;
    if (enricherData && "damage" in enricherData && enricherData.damage?.parts) return;
    if (!("activities" in this.data.system) || !this.data.system.activities) return;
    const activities = this.data.system.activities as Record<string, I5eActivity>;
    const primary = activities[primaryId];
    if (primary?.type !== "attack" || !primary.damage) return;

    // a staff's extra parts include its restricted modifiers (Staff of Withering's charged 2d10),
    // so only the unrestricted ones are candidates
    const candidates = this.parsingType === "staff"
      ? DDBItem.getDamageParts(this.ddbDefinition.grantedModifiers
        .filter((mod) => mod.type === "damage" && !mod.restriction && CONFIG.DND5E.damageTypes[mod.subType]))
      : this.damageParts.slice(1);

    const unclaimed = DDBItem.unclaimedExtraDamageParts(
      candidates,
      Object.entries(activities).filter(([id]) => id !== primaryId).map(([, activity]) => activity),
    );
    if (unclaimed.length === 0) return;
    primary.damage.parts = [...(primary.damage.parts ?? []), ...foundry.utils.deepClone(unclaimed)];
  }

  /**
   * DDB often ships the damage of a weapon's save as a restricted damage modifier as well, which
   * the parser turns into a "Restriction:" attack activity: a second attack roll for damage the
   * save already rolls. Such an attack is dropped when a save activity on the item rolls the same
   * dice against the save the restriction names. Where no save carries the dice (wound damage
   * that a save ends, on-hit dice beside a condition-only save) the attack is the only home of
   * that damage and stays.
   */
  #foldRestrictedSaveAttacks(): void {
    if (this.#restrictedSaveAttacks.length === 0) return;
    if (!("activities" in this.data.system) || !this.data.system.activities) return;
    const activities = this.data.system.activities as Record<string, I5eActivity>;
    const saves = Object.values(activities).filter((activity) => activity.type === "save");
    if (saves.length === 0) return;

    for (const restricted of this.#restrictedSaveAttacks) {
      const { number, denomination } = restricted.damage;
      if (!number || !denomination) continue;
      const { abilities, dc } = DDBItem.restrictionSave(restricted.restriction);
      const covered = saves.some((activity) => {
        const saveAbilities = Array.from(activity.save?.ability ?? []);
        if (abilities.length > 0 && !abilities.some((ability) => saveAbilities.includes(ability))) return false;
        const formula = activity.save?.dc?.formula;
        if (dc && formula && (/^\d+$/).test(formula) && formula !== dc) return false;
        return (activity.damage?.parts ?? []).some((part) => part.number === number && part.denomination === denomination);
      });
      if (!covered) continue;
      // DDB restrictions carry stray whitespace ("Save DC: 15 Dex.  "), which Foundry's string
      // field trims from the activity name when the activity is built live
      const squash = (name: string): string => name.replace(/\s+/g, " ").trim();
      const name = squash(restricted.name);
      for (const [id, activity] of Object.entries(activities)) {
        if ((activity.type === "attack" || activity.type === "damage") && squash(activity.name ?? "") === name) delete activities[id];
      }
    }
  }

  /**
   * The charge cost of a spell cast from an item. DDB states a fixed cost as the maximum alone
   * (`minNumberConsumed` null, Lesser Restoration's 2 charges on a Staff of Healing) and a
   * variable cost as a min-max range (Cure Wounds' 1 to 4), so the minimum wins, then the
   * maximum, and only then the item's generic cost. Zero is a real cost and survives.
   */
  static itemSpellChargeCost(
    limitedUse: { minNumberConsumed?: number | string | null; maxNumberConsumed?: number | string | null } | null | undefined,
    fallback: number | string | null | undefined,
  ): { cost: number; min: number | null; max: number | null; variable: boolean } {
    const count = (value: number | string | null | undefined): number | null => {
      if (value === null || value === undefined || value === "") return null;
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    };
    const min = count(limitedUse?.minNumberConsumed);
    const max = count(limitedUse?.maxNumberConsumed);
    const cost = min ?? max ?? count(fallback) ?? 1;
    return { cost, min, max, variable: min !== null && max !== null && max > min };
  }

  /**
   * The consumption scaling ceiling for a variable charge cost. dnd5e offers scaling values 1 to
   * max and spends `cost + value - 1`, so the ceiling is the size of the range, capped by the
   * charges left.
   */
  static itemSpellChargeScalingMax(min: number, max: number): string {
    const levels = max - min + 1;
    return min === 1
      ? `min(@item.uses.value,${levels})`
      : `min(@item.uses.value - ${min - 1},${levels})`;
  }

  /**
   * The spell level of a generic Spell Scroll from its name, or null for named scrolls
   * ("Spell Scroll of Fireball", "Spell Scroll: Shield"). DDB writes the level as "(Level 3)" in
   * 2024, "(3rd Level)" in 2014, and the cantrip as "(Cantrip)" or "(0 - Cantrip)".
   */
  static scrollSpellLevel(name: string): number | null {
    const match = name.match(/^Spell Scroll \((?:Level (\d)|(\d)(?:st|nd|rd|th) Level|(?:0 - )?(Cantrip))\)/i);
    if (!match) return null;
    if (match[3]) return 0;
    return Number(match[1] ?? match[2]);
  }

  /** The spell level of a DDB tattoo name, "Spellwrought Tattoo, 5th level" or ", Cantrip", or null. */
  static tattooSpellLevel(name: string): number | null {
    const match = name.match(/^Spellwrought Tattoo,\s*(?:(\d)(?:st|nd|rd|th) level|(Cantrip))\b/i);
    if (!match) return null;
    if (match[2]) return 0;
    return Number(match[1]);
  }

  /** A spell level written anywhere in a name: "(Level 5)", "(5th Level)", "(5th)" or "(Cantrip)". */
  static SPELL_LEVEL_ANNOTATION = /\((?:Level (\d)|(\d)(?:st|nd|rd|th)(?: Level)?|(?:0 - )?(Cantrip))\)/i;

  /** The spell level a name carries in parentheses, or null. */
  static spellLevelAnnotation(name: string): number | null {
    const match = name.match(DDBItem.SPELL_LEVEL_ANNOTATION);
    if (!match) return null;
    if (match[3]) return 0;
    return Number(match[1] ?? match[2]);
  }

  /** The spell carrier a DDB item name is, see DICTIONARY.magicitems.spellCarriers. */
  static spellCarrier(ddbName: string): IDDBSpellCarrier | undefined {
    return DICTIONARY.magicitems.spellCarriers.find((carrier) => carrier.ddbName.test(ddbName));
  }

  /**
   * The spell names a carrier's name could hold, best first. DDB's own name and the carrier words
   * are removed ("Spell Scroll (Level 5)", "Enspelled", "Tattoo"), then the rest is cut at "of",
   * ":", "," and " - " and at parentheses, since the spell may itself contain "of" (Wall of Fire).
   * The whole remainder comes first, then what follows a cut or sits in parentheses, then the rest
   * with its parentheses dropped, then what precedes a cut, longest first within each: the part
   * before a cut, or outside the parentheses, is usually the item's own noun, which can also be a
   * spell's name ("Shield of Sleep" casts Sleep, "Shield (Mirror Image)" Mirror Image, neither
   * Shield). "Longsword of Wall of Fire" offers "Longsword of Wall of Fire", "Wall of Fire", "Fire", "Longsword of Wall" and
   * "Longsword". An unrenamed carrier offers nothing.
   */
  static carrierSpellCandidates(name: string, ddbName: string, carrier: IDDBSpellCarrier): string[] {
    const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let text = utils.nameString(name).replace(new RegExp(DDBItem.SPELL_LEVEL_ANNOTATION.source, "gi"), " ");
    const base = utils.nameString(ddbName).replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (base) text = text.replace(new RegExp(`\\b${escape(base)}\\b`, "i"), " ");
    text = text.replace(carrier.words, " ").replace(/\s+/g, " ").trim();

    // candidate -> rank: 0 the whole remainder, 1 after a cut or in parentheses, 2 before a cut.
    // A piece with its parentheses dropped ranks half a step below the parenthesised spell, so
    // "Shield (Mirror Image)" casts Mirror Image rather than Shield.
    const candidates = new Map<string, number>();
    const add = (piece: string, rank: number) => {
      const variants: [string, number][] = [[piece, rank], [piece.replace(/\([^)]*\)/g, " "), Math.max(rank, 1) + 0.5]];
      for (const [variant, variantRank] of variants) {
        const trimmed = variant
          .replace(/[()]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .replace(/^[\s:,;-]+|[\s:,;-]+$/g, "")
          .replace(/^(?:of|with|containing)\s+/i, "")
          .replace(/\s+(?:of|with)$/i, "")
          .trim();
        if (trimmed && variantRank < (candidates.get(trimmed) ?? Infinity)) candidates.set(trimmed, variantRank);
      }
    };
    add(text, 0);
    for (const match of text.matchAll(/\(([^)]+)\)/g)) add(match[1], 1);
    for (const match of text.matchAll(/\s+of\s+|\s*[:,;]\s*|\s+-\s+/gi)) {
      add(text.slice(0, match.index), 2);
      add(text.slice(match.index + match[0].length), 1);
    }
    return [...candidates.entries()]
      .sort(([a, rankA], [b, rankB]) => rankA - rankB || b.length - a.length)
      .map(([candidate]) => candidate);
  }

  /**
   * The spells compendium entry a carrier's name holds: the longest candidate that is a spell's
   * name, in the item's ruleset when the compendium has both printings.
   */
  static carrierSpellEntry<T extends object>(index: Iterable<T>, candidates: string[], item2024: boolean): T | undefined {
    const entries = [...index];
    const bareName = (name: unknown) => utils.nameString(String(name ?? "")).replace(/\s*\(Legacy\)\s*$/i, "").trim().toLowerCase();
    const rules = item2024 ? "2024" : "2014";
    for (const candidate of candidates) {
      const wanted = candidate.toLowerCase();
      const matches = entries.filter((entry) => bareName((entry as { name?: string }).name) === wanted
        || bareName(foundry.utils.getProperty(entry, "flags.ddbimporter.originalName")) === wanted);
      if (matches.length === 0) continue;
      return matches.find((entry) => foundry.utils.getProperty(entry, "system.source.rules") === rules) ?? matches[0];
    }
    return undefined;
  }

  /**
   * The save DC and attack bonus a carrier casts its spell with: the item's printed values when it
   * has its own (Spell Gems), else the spell scroll table at the nearest level at or below.
   */
  static carrierSpellChallenge(
    level: number,
    description: string,
    carrier: IDDBSpellCarrier,
    table: Record<number, { dc: number; bonus: number }>,
  ): { dc: number; bonus: number } | null {
    if (carrier.printedValues) {
      const printed = DDBDescriptions.plainText(description)
        .match(/saving throw DC is (\d+) and (?:has an? |its attack bonus is )?\+(\d+)(?: attack bonus)?/i);
      if (printed) return { dc: Number(printed[1]), bonus: Number(printed[2]) };
    }
    for (let l = level; l >= 0; l--) {
      if (table[l]) return table[l];
    }
    return null;
  }

  /** The fixed part of an item-bonus DC, "DC = 16 + the axe's bonus", or null. */
  static parseItemBonusSaveDC(description: string): number | null {
    const text = DDBDescriptions.plainText(description);
    const match = text.match(/DC (?:equals |is equal to |is |= )?(\d+) (?:plus|\+) (?:the|this) [\w\s'’-]{1,30}?['’]s? bonus/i);
    return match ? Number(match[1]) : null;
  }

  #generateSave() {
    const description = this.ddbDefinition.description ?? "";
    const save = DDBItem.parseSaveFromDescription(description);
    if (!save) return;
    // Only where system.magicalBonus is set: the field is blank-able, and a sheet save on a
    // magical item without a bonus writes "", which makes "16 + @item.magicalBonus" roll DC 0.
    // Other item types have no system.magicalBonus; their variants' enrichers bake the DC.
    const bonusDC = !save.dc?.formula && !save.dc?.calculation
      && ["weapon", "staff", "ammunition"].includes(this.parsingType ?? "")
      && (this.#getMagicalBonus(true) as number) > 0
      ? DDBItem.parseItemBonusSaveDC(description)
      : null;
    if (bonusDC) save.dc = { calculation: "", formula: `${bonusDC} + ${DDBItem.MAGICAL_BONUS_REF}` };
    if (save.dc?.formula && (/^\d+$/).test(save.dc.formula)) {
      const abilityNames = (save.ability ?? [])
        .map((key) => DICTIONARY.actor.abilities.find((ability) => ability.value === key)?.long)
        .filter((name): name is T5eAbilityLongNames => Boolean(name));
      const stageDC = Vestige.getStageSaveDC(this.ddbName, description, abilityNames);
      if (stageDC) save.dc = { calculation: "", formula: stageDC };
    }
    this.actionData.save = save;
  }

  /**
   * The activation a wondrous item's own text states, earliest mention first. 2014 items say
   * "as an action" or "use an action"; 2024 items "take a Magic action", "as a Utilize action" or
   * "requires a Magic action". A spell cast from the item with no wording keeps the default: the
   * cast activity carries the spell's own casting time.
   */
  static ACTIVATION_WORDING = /(?<bonus>bonus action)|(?<reaction>reaction)|(?<action>(?:as|take|takes|taking) (?:a|an|the) (?:magic |utilize |study |search |influence )?action|(?:use|uses|using|spend|spends|requires) (?:a|an|your|its) (?:magic |utilize )?action)/i;


  #generateActivityActivation() {
    // default
    this.actionData.activation = ["armor"].includes(this.parsingType ?? "")
      ? { type: "none", value: 1, condition: "" }
      : { type: "action", value: 1, condition: "" };

    // 2024 rules: drinking or administering a potion is a Bonus Action (the DDB text never says
    // so, it only describes the effect), and that is how the SRD 2024 potions ship. DDB
    // tags only a few potions "Potion"; the rest carry it as the item type.
    const potionType = [this.ddbDefinition.filterType, this.ddbDefinition.subType, this.overrides.ddbType].includes("Potion");
    if (this.is2024 && (this.isPotion || potionType)) {
      this.actionData.activation = { type: "bonus", value: 1, condition: "" };
    }

    // gear whose own use is a Bonus Action ("As a Bonus Action, you can drink a vial of Antitoxin",
    // "lighting a Torch takes a Bonus Action"); potions are left out, as their texts also describe
    // bonus actions taken after drinking
    if (this.ddbDefinition.filterType === "Other Gear"
      && (/\bas a bonus action, you can\b|\btakes a bonus action\b|\byou can take a bonus action to\b/i).test(this.ddbDefinition.description ?? "")) {
      this.actionData.activation = { type: "bonus", value: 1, condition: "" };
    }

    // an oil is applied, not drunk: "Applying the oil takes 10 minutes" (both printings)
    const applying = (/\bApplying the oil takes (\d+) minutes?\b/i).exec(this.ddbDefinition.description ?? "");
    if (applying) {
      this.actionData.activation = { type: "minute", value: Number(applying[1]), condition: "" };
    }

    if (["wondrous", "armor"].includes(this.parsingType ?? "")) {
      let action: TActivationCost = ["wondrous"].includes(this.parsingType ?? "") ? "special" : "none";
      const match = (this.ddbDefinition.description ?? "").match(DDBItem.ACTIVATION_WORDING);
      if (match?.groups) {
        if (match.groups.bonus) action = "bonus";
        else if (match.groups.reaction) action = "reaction";
        else if (match.groups.action) action = "action";
      }

      this.actionData.activation = { type: action ?? "none", value: action ? 1 : undefined, condition: "" };
    }

  }

  #fixedAttackCheck() {
    const attachRegex = /makes its attack roll with a \+(\d+) bonus/;
    const attackMatch = (this.ddbDefinition.description ?? "").match(attachRegex);
    if (attackMatch) {
      this.actionData.isFlat = true;
      this.actionData.extraAttackBonus = attackMatch[1];
      this.actionData.ability = "none";
      this.actionData.spellAttack = true;
    }

    const attackTypeRegex = /(ranged|melee) (spell|weapon|unarmed) attack/;
    const attackTypeMatch = (this.ddbDefinition.description ?? "").match(attackTypeRegex);
    if (attackTypeMatch) {
      this.actionData.spellAttack = attackTypeMatch[2] === "spell";
      this.actionData.rangedAttack = attackTypeMatch[1] === "ranged";
      this.actionData.meleeAttack = attackTypeMatch[1] === "melee";
    }

  }

  #generateActionData() {
    this.actionData.duration = this.#getActivityDuration();
    this.actionData.range = this.#getActivityRange();
    this.#generateActivityActivation();
    this.#generateSave();
    this.#fixedAttackCheck();
  }


  #generateAmmunitionDamage() {
    // first damage part
    // blowguns and other weapons rely on ammunition that provides the damage parts
    if (this.ddbDefinition.damage && this.ddbDefinition.damage.diceString && this.ddbDefinition.damageType) {
      const damageString = utils.parseDiceString(this.ddbDefinition.damage.diceString).diceString;
      const damage = SystemHelpers.buildDamagePart({
        damageString,
        type: this.ddbDefinition.damageType.toLowerCase(),
      });
      this.damageParts.push(damage);
    }

    // additional damage parts
    if (this.enricher.combineGrantedDamageModifiers) {
      this.damageParts.push(...DDBItem.getCombinedDamageModifiers(this.ddbDefinition.grantedModifiers));
    } else {
      const additionalDamageParts = DDBItem.getDamageParts(
        this.ddbDefinition.grantedModifiers
          .filter((mod) => mod.type === "damage" && (!mod.restriction || mod.restriction === "")),
      );
      this.damageParts.push(...additionalDamageParts);
    }

    // Add saving throw additional
    // e.g. arrow of slaying is "DC 17 Constitution for Half Damage",
    this.ddbDefinition.grantedModifiers
      .filter((mod) => mod.type === "damage" && mod.restriction && mod.restriction !== "")
      .forEach((mod) => {
        if (!mod.restriction) return; // filtered above, narrow for typing
        const damageParts = DDBItem.getDamageParts([mod]);

        if (damageParts.length === 0) {
          const saveSearch = /DC (\d+) (\w+) /i;
          const saveMatch = mod.restriction.match(saveSearch);

          this.additionalActivities.push({
            name: saveMatch ? `Save` : "Additional Damage",
            type: saveMatch ? "save" : "damage",
            options: {
              generateDamage: true,
              damageParts,
              includeBaseDamage: false,
              saveOverride: saveMatch
                ? {
                  dc: {
                    formula: `${saveMatch[1]}`,
                    calculation: "",
                  },
                  ability: [saveMatch[2].toLowerCase().substring(0, 3)],
                }
                : null,
            },
          });
        }
      });
  }

  #generateGrantedModifiersDamageParts() {
    // DDB files both healing amounts and maximum hit point increases as bonus/hit-points; the
    // dice block tells them apart (EffectGenerator turns the dice-less ones into hp.bonuses.overall)
    const healingModifiers = this.ddbDefinition.grantedModifiers.filter(
      (mod) => mod.type === "bonus" && mod.subType === "hit-points" && (mod.dice ?? mod.die),
    );
    if (healingModifiers) {
      const healingDamageParts = DDBItem.getDamageParts(healingModifiers, "healing");
      this.healingParts.push(...healingDamageParts);
    }

    if (this.enricher.combineGrantedDamageModifiers) {
      this.damageParts.push(...DDBItem.getCombinedDamageModifiers(this.ddbDefinition.grantedModifiers));
    } else {
      const additionalDamageParts = DDBItem.getDamageParts(
        this.ddbDefinition.grantedModifiers
          .filter((mod) => mod.type === "damage" && CONFIG.DND5E.damageTypes[mod.subType]),
      );
      this.damageParts.push(...additionalDamageParts);
    }

  }

  #generateStaffDamageParts() {
    const weaponBehavior = this.ddbDefinition.weaponBehaviors[0];
    if (weaponBehavior) {
      const versatile = (weaponBehavior.properties ?? []).find((property) => property.name === "Versatile");
      if (versatile && versatile.notes) {
        this.versatileDamage = SystemHelpers.buildDamagePart({
          damageString: utils.parseDiceString(versatile.notes).diceString,
        });
      }

      // first damage part
      // blowguns and other weapons rely on ammunition that provides the damage parts
      if (weaponBehavior.damage && weaponBehavior.damage.diceString && weaponBehavior.damageType) {
        const damageString = utils.parseDiceString(weaponBehavior.damage.diceString).diceString;
        const damage = SystemHelpers.buildDamagePart({
          damageString,
          type: weaponBehavior.damageType.toLowerCase(),
          stripMod: true,
        });
        this.damageParts.push(damage);
      }
    }

    // additional damage parts
    this.#generateGrantedModifiersDamageParts();

  }

  /**
   * The damage types a restriction gives an untyped ("additional") extra, or [] when it names none.
   * Types come from a "<list> damage" phrase, preferring one attached to an amount ("an extra 1d6
   * necrotic damage") and skipping trigger wording ("that does fire damage", "resistant to fire
   * damage", "when you take fire damage"); else the dragon breath types where the restriction, or a
   * "type varies" restriction's item text, ties the damage to a breath weapon.
   */
  static restrictionDamageTypes(restrictionText: string | null | undefined, description = ""): string[] {
    const restriction = (restrictionText ?? "").toLowerCase();
    const synonyms: Record<string, string> = { ice: "cold", electrical: "lightning", electric: "lightning" };
    const list = "((?:[a-z]+(?:,\\s*(?:or|and)\\s+|,\\s*|\\s+(?:or|and)\\s+))*[a-z]+)\\s+damage\\b";
    const trigger = /(?:that (?:does|deals)|resistant to|immune to|\btakes?|\bdeals? with)\s+$/;
    const phrases = [...restriction.matchAll(new RegExp(list, "g"))]
      .filter((match) => !trigger.test(restriction.slice(0, match.index)))
      .map((match) => ({ words: match[1], amount: (/\d+(?:d\d+)?(?:\s*\+\s*\d+)?\s+(?:extra\s+)?$/).test(restriction.slice(0, match.index)) }));
    const phrase = (phrases.find((p) => p.amount) ?? phrases[0])?.words ?? "";
    const named = new Set<string>();
    for (const word of phrase.match(/[a-z]+/g) ?? []) {
      const type = synonyms[word] ?? word;
      if (CONFIG.DND5E.damageTypes[type as keyof typeof CONFIG.DND5E.damageTypes]) named.add(type);
    }
    if (named.size > 0) return Array.from(named);
    const breath = (/\bbreath (?:weapon|type)\b/).test(restriction)
      || ((/type varies/).test(restriction) && (/\bbreath weapon\b/i).test(description));
    if (breath) return Array.from(new Set(Object.values(DICTIONARY.parsing.dragonAncestryDamageTypes)));
    return [];
  }

  /**
   * The damage types of a weapon's damage modifier. DDB's "additional" subtype is not a type: it is
   * extra damage of the weapon's own type (Dragon Slayer), left untyped so dnd5e rolls it as the
   * weapon's; or a type the item leaves open, which becomes a choice in the damage dialog
   * (`restrictionDamageTypes`).
   */
  #modifierDamageTypes(mod: { subType?: string | null; restriction?: string | null }): string[] {
    if (mod.subType !== "additional") return mod.subType ? [mod.subType] : [];
    const types = DDBItem.restrictionDamageTypes(mod.restriction, this.ddbDefinition.description ?? "");
    if (types.length > 0) return types;
    // a firearm has no base damage for dnd5e's untyped fallback (its damage is an activity part), so
    // the extra takes the gun's own type
    const own = this.isFirearm ? this.getDamageType() : undefined;
    return own ? [own] : [];
  }

  getDamageType(): I5eDamageType | undefined {
    if (this.ddbDefinition.damageType) {
      const damageTypeReplace = this.ddbDefinition.grantedModifiers.find((mod) =>
        mod.type === "replace-damage-type"
        && (!mod.restriction || mod.restriction === ""),
      );

      const damageType: I5eDamageType = damageTypeReplace
        ? damageTypeReplace.subType.toLowerCase() as I5eDamageType
        : this.ddbDefinition.damageType.toLowerCase() as I5eDamageType;
      return damageType;
    } else {
      return undefined;
    }
  }

  /**
   * Great Weapon Fighting's die modifier for this weapon's damage dice, baked onto the damage
   * parts because dnd5e 6 has no rule change that alters a die result. The Fighting Style enricher
   * ships an AC5e effect that applies it at roll time from the attack's actual grip, so this stands
   * down when AC5e is installed.
   * @returns {string[]} the dice modifiers to add, empty when none apply
   */
  get greatWeaponFightingModifiers(): string[] {
    if (this.parsingType !== "weapon") return [];
    if (this.ddbDefinition.attackType !== 1) return [];
    if (SystemHelpers.effectModules().ac5eInstalled) return [];
    if (this.flags.classFeatures.includes("greatWeaponFighting2024")) return ["min3"];
    if (this.flags.classFeatures.includes("greatWeaponFighting")) return ["r<=2"];
    return [];
  }

  /**
   * Adds dice modifiers to a damage part that rolls dice; a flat or custom formula part is left alone.
   * @param {I5eDamagePart} damage the damage part to modify
   * @param {string[]} modifiers the dice modifiers to add
   */
  static addDamageDieModifiers(damage: I5eDamagePart, modifiers: string[]): void {
    if (modifiers.length === 0 || !damage.number || !damage.denomination || damage.custom?.enabled) return;
    damage.modifiers = [...new Set([...(damage.modifiers ?? []), ...modifiers])];
  }

  #generateWeaponDamageParts() {
    const greatWeaponFighting = this.greatWeaponFightingModifiers;
    const twoHanded = (this.ddbDefinition.properties ?? []).find((property) => property.name === "Two-Handed");

    const damageType = this.getDamageType();

    const versatile = (this.ddbDefinition.properties ?? []).find((property) => property.name === "Versatile");
    if (versatile && versatile.notes) {
      this.versatileDamage = SystemHelpers.buildDamagePart({
        damageString: utils.parseDiceString(versatile.notes).diceString,
      });
      // the versatile part is only rolled when the weapon is held in two hands
      DDBItem.addDamageDieModifiers(this.versatileDamage, greatWeaponFighting);
    }

    // a Versatile weapon's base damage is its one-handed damage, so only Two-Handed weapons qualify
    const fightingStyleDiceMod = twoHanded ? greatWeaponFighting : [];

    // if we are a martial artist and the weapon is eligable we may need to use a bigger dice type.
    // this martial arts die info is added to the weapon flags before parse weapon is called
    const martialArtsDie = this.flags.martialArtsDie;

    if (Number.isInteger(this.ddbDefinition.fixedDamage)) {
      // a flat amount is the part's bonus (dnd5e's Blowgun stores `bonus: "1"`); the dice parser
      // would write it as "+ 1", which only fits a custom formula
      const damage = SystemHelpers.buildDamagePart({
        damageString: String(this.ddbDefinition.fixedDamage),
        stripMod: true,
        type: damageType,
      });
      this.damageParts.push(damage);
    } else if (this.ddbDefinition.damage && this.ddbDefinition.damage.diceString && damageType) {
      let diceString = this.ddbDefinition.damage.diceString;
      if (martialArtsDie.diceValue && martialArtsDie.diceString && this.ddbDefinition.damage.diceValue
        && martialArtsDie.diceValue > this.ddbDefinition.damage.diceValue
      ) {
        diceString = martialArtsDie.diceString;
      }
      const damage = SystemHelpers.buildDamagePart({
        damageString: utils.parseDiceString(diceString).diceString,
        stripMod: true,
        type: damageType,
      });
      DDBItem.addDamageDieModifiers(damage, fightingStyleDiceMod);
      this.damageParts.push(damage);
    }

    // a flat weapon-attack damage modifier beside an own attack bonus repeats the magical bonus,
    // which dnd5e already adds to the damage (Zeal's "+3")
    const ownAttack = this.#ownWeaponAttack;
    const repeatsOwnBonus = (mod: IModifiersMod) => ownAttack.bonus > 0
      && Effects.EffectGenerator.OWN_WEAPON_ATTACK_SUBTYPES.includes(mod.subType ?? "")
      && !mod.dice?.diceString;
    const modsOnWeapon = this.ddbDefinition.grantedModifiers.filter((mod) => mod.type === "damage" && !repeatsOwnBonus(mod));
    const unfilteredDamageMods = modsOnWeapon.length === 0
      ? DDBModifiers.getModifiers(this.ddbData, "item")
        .filter((mod) => mod.type === "damage" && this.ddbDefinition.id === mod.componentId
          && this.ddbDefinition.entityTypeId === mod.componentTypeId && !repeatsOwnBonus(mod))
      : modsOnWeapon;

    // console.error(`Weapon mods for ${this.name}`, {
    //   unfilteredDamageMods,
    //   modsOnWeapon,
    //   raw: DDBModifiers.getModifiers(this.ddbData, "item"),
    //   filtered: DDBModifiers.getModifiers(this.ddbData, "item")
    //     .filter((mod) => mod.type === "damage" && this.ddbDefinition.id === mod.componentId
    //       && this.ddbDefinition.entityTypeId === mod.componentTypeId),
    // })

    // additional damage parts with no restrictions
    const unfilteredParts: I5eDamagePart[] = [];
    unfilteredDamageMods
      .filter((mod) => !mod.restriction || mod.restriction === "")
      .forEach((mod) => {
        const die = mod.dice ? mod.dice : mod.die ? mod.die : undefined;
        const damagePart = die ? die.diceString : mod.value;
        if (damagePart) {
          const damage = SystemHelpers.buildDamagePart({
            damageString: utils.parseDiceString(String(damagePart)).diceString,
            stripMod: true,
            types: this.#modifierDamageTypes(mod),
          });
          DDBItem.addDamageDieModifiers(damage, fightingStyleDiceMod);
          unfilteredParts.push(damage);
        }
      });


    for (const extra of ownAttack.extraDamage) {
      const damage = SystemHelpers.buildDamagePart({
        damageString: utils.parseDiceString(extra.diceString).diceString,
        stripMod: true,
        type: extra.type,
      });
      DDBItem.addDamageDieModifiers(damage, fightingStyleDiceMod);
      unfilteredParts.push(damage);
    }

    if (this.enricher.combineGrantedDamageModifiers) {
      this.damageParts.push(...DDBItem.filterCombinedDamageParts(unfilteredParts));
    } else {
      this.damageParts.push(...unfilteredParts);
    }


    const restrictions: string[] = [];
    // loop over restricted damage types
    unfilteredDamageMods
      .filter((mod) => mod.restriction && mod.restriction !== "")
      .forEach((mod) => {
        if (!mod.restriction) return; // filtered above, narrow for typing
        const die = mod.dice ? mod.dice : mod.die ? mod.die : undefined;
        const damagePart = die
          ? die.diceString
          : mod.value
            ? `${mod.value}`
            : undefined;
        if (damagePart) {
          const damage = SystemHelpers.buildDamagePart({
            damageString: damagePart,
            stripMod: true,
            types: this.#modifierDamageTypes(mod),
          });

          const viciousWeapon = this.ddbName.startsWith("Vicious ");
          const critSubset = viciousWeapon ? null : DDBItem.critSubsetName(mod.restriction);
          if (critSubset) {
            // extra damage on a critical hit against some creatures is not an attack of its own,
            // it is rolled beside the weapon attack when it applies
            this.additionalActivities.push({
              name: critSubset,
              type: "damage",
              options: {
                generateDamage: true,
                damageParts: [damage],
                includeBaseDamage: false,
                generateActivation: true,
                activationOverride: { type: "special", value: null, condition: mod.restriction.trim() },
              },
            });
            restrictions.push(mod.restriction);
          } else if (!viciousWeapon) {
            const includeBaseDamage = DDBItem.restrictionIncludesBase(this.ddbDefinition.description, damagePart, {
              restriction: mod.restriction,
              damageTypes: this.#modifierDamageTypes(mod),
            });

            const naturalTwenty = DDBItem.NATURAL_TWENTY_RESTRICTION.test(mod.restriction);
            const criticalBonus = naturalTwenty
              && (DDBItem.CRITICAL_HIT_RESTRICTION.test(mod.restriction)
                || utils.getSetting<boolean>("natural-twenty-damage-as-critical"));
            // a roll of 20 kept out of the critical bonus is only known once the attack is rolled,
            // so it is a damage roll used after it, not a second attack
            const naturalTwentyRoll = naturalTwenty && !criticalBonus;
            // DDB's wording stays in the activation condition and chat flavor
            const restrictionLabel = naturalTwentyRoll ? DDBItem.NATURAL_TWENTY_LABEL : mod.restriction;

            if (DDBItem.UNCONDITIONAL_RESTRICTION.test(mod.restriction)) {
              // every hit's damage: the weapon attack rolls it. The "Restriction:" attack is still
              // generated, so the ids of the activities after it do not shift, and is removed later
              this.damageParts.push(damage);
              this.#unconditionalRestrictions.push(DDBItem.restrictionName(mod.restriction));
            } else if (criticalBonus) {
              // the result of the attack roll rather than an attack of its own; the attack is still
              // generated, so the ids of the activities after it do not shift, and is removed later
              this.#naturalTwentyDamage.push({
                name: DDBItem.restrictionName(mod.restriction),
                damage,
                namesSave: DDBItem.RESTRICTION_NAMES_SAVE.test(mod.restriction),
              });
            } else if (DDBItem.RESTRICTION_NAMES_SAVE.test(mod.restriction)) {
              this.#restrictedSaveAttacks.push({ name: DDBItem.restrictionName(restrictionLabel), restriction: mod.restriction, damage });
            }
            this.additionalActivities.push({
              name: `${DDBItem.RESTRICTION_ID_PREFIX}${restrictionLabel}`,
              type: naturalTwentyRoll ? "damage" : "attack",
              options: naturalTwentyRoll
                ? {
                  generateDamage: true,
                  damageParts: [damage],
                  includeBaseDamage: false,
                  // a natural 20 is a critical hit, so its dice double
                  allowCritical: true,
                  chatFlavor: mod.restriction ?? "",
                  generateActivation: true,
                  activationOverride: { type: "special", value: null, condition: mod.restriction.trim() },
                }
                : {
                  generateDamage: true,
                  damageParts: [damage],
                  includeBaseDamage: includeBaseDamage || (this.enricher.activity?.additionalDamageIncludeBase ?? false),
                  chatFlavor: mod.restriction ?? "",
                },
            });
            restrictions.push(mod.restriction);
          }
          if (viciousWeapon && !this.ddbName.includes("Net")) {
            this.activityOptions.criticalDamage = "7";
          }
        }
      });

    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.restrictions", restrictions);
    // add damage modifiers from other sources like improved divine smite
    if (this.flags.damage.parts) {
      this.flags.damage.parts.forEach((part) => {
        const damage = SystemHelpers.buildDamagePart({
          damageString: String(part[0]),
          stripMod: true,
          type: part[1],
        });
        this.damageParts.push(damage);
      });
    }
  }

  /**
   * Gets the DND5E weapontype (simpleM, martialR etc.) as string
   * Supported Types only: Simple/Martial Melee/Ranged and Ammunition (Firearms in D&DBeyond)
   * @returns {string} WeaponType
   */
  #getWeaponType(): TWeaponType {
    const type = DICTIONARY.weapon.weaponType.find(
      (type) => type.categoryId === this.ddbDefinition.categoryId,
    );
    const range = DICTIONARY.weapon.weaponRange.find(
      (type) => type.attackType === this.ddbDefinition.attackType,
    );

    const isAdvancedWeapon = (this.ddbDefinition.description ?? "").includes("Mastery of Advanced Weapons requires military training and skill");
    if (isAdvancedWeapon) {
      if (range) return `advanced${range.value}` as TWeaponType;
      else return "advancedM";
    }

    if (type && range) {
      return `${type.value}${range.value}` as TWeaponType;
    } else {
      return "simpleM";
    }
  }

  #getArmorType(): TArmorType | "clothing" | "bonus" | null {
    // get the generic armor type
    const nameEntry = DICTIONARY.equipment.armorType.find((type) => type.name === this.ddbDefinition.type);
    const idEntry = DICTIONARY.equipment.armorType.find((type) => type.id === this.ddbDefinition.armorTypeId);

    const armorType = nameEntry !== undefined
      ? nameEntry.value
      : idEntry !== undefined
        ? idEntry.value
        : "medium";

    return armorType;
  }

  #generateArmorMaxDex() {
    if (!("armor" in this.data.system)) return;
    const armorData = this.data.system.armor;
    if (!armorData) return;
    let maxDexModifier;
    switch (this.systemType.value) {
      case "heavy":
        maxDexModifier = 0;
        break;
      case "medium":
        maxDexModifier = this.flags.maxMediumArmorDex ?? 2;
        break;
      default:
        maxDexModifier = null;
        break;
    }
    const maxDexMods = DDBModifiers.filterModifiersOld(this.ddbDefinition.grantedModifiers, "set", "ac-max-dex-modifier");
    const itemDexMaxAdjustment = DDBModifiers.getModifierSum(maxDexMods, this.raw?.character);
    if (maxDexModifier !== null && Number.isInteger(itemDexMaxAdjustment) && Number(itemDexMaxAdjustment) > maxDexModifier) {
      maxDexModifier = Number(itemDexMaxAdjustment);
    }

    armorData.dex = maxDexModifier;
  }

  #determineOtherGearTypeIdOneType() {
    switch (this.ddbDefinition.subType) {
      case "Potion":
        this.documentType = "consumable";
        this.systemType.value = "potion";
        this.parsingType = "consumable";
        this.overrides.ddbType = this.ddbDefinition.subType;
        break;
      case "Tool":
        this.documentType = "tool";
        this.parsingType = "tool";
        this.overrides.ddbType = this.ddbDefinition.subType;
        break;
      case "Ammunition":
        this.documentType = "consumable";
        this.systemType.value = "ammo";
        this.parsingType = "ammunition";
        this.overrides.ddbType = this.ddbDefinition.subType;
        break;
      case "Arcane Focus":
      case "Holy Symbol":
      case "Druidic Focus":
        this.documentType = "equipment";
        this.parsingType = "wondrous";
        this.overrides.ddbType = this.ddbDefinition.subType;
        this.overrides.earlyProperties.add("foc");
        if (this.rawDDBName.toLowerCase().includes("wand")) {
          this.systemType.value = "wand";
        } else if (this.rawDDBName.toLowerCase().includes("rod")) {
          this.systemType.value = "rod";
        } else if (this.rawDDBName.toLowerCase().includes("staff")) {
          this.documentType = "weapon";
          this.systemType.value = "simpleM";
          this.systemType.baseItem = "quarterstaff";
          this.parsingType = "weapon";
        } else {
          this.systemType.value = "trinket";
        }
        break;
      case "Vehicle":
      case "Mount":
        this.#getLootType(this.ddbDefinition.subType);
        break;
      default: {
        // console.warn(`Default subtype for ${this.name}`, {
        //   this: this,
        //   clothingItem: DDBItem.CLOTHING_ITEMS.includes(this.ddbDefinition.name),
        //   clothingExpressions: !this.isContainer && this.isOuterwearTag && !this.isContainerTag,
        // });
        // if (this.isMealTag) {
        //   this.documentType = "consumable";
        //   this.systemType.value = "food";
        //   this.parsingType = "consumable";
        //   // this.overrides.ddbType = this.ddbDefinition.subType;
        // } else
        // DDB's name, so a character's rename keeps the type
        if ((!this.isContainer && this.isOuterwearTag && !this.isContainerTag)
          || DDBItem.CLOTHING_ITEMS.includes(this.ddbName)
        ) {
          this.documentType = "equipment";
          this.systemType.value = "clothing";
          this.parsingType = "wondrous";
          this.overrides.ddbType = "Clothing";
          this.overrides.armorType = "clothing"; // might not need this anymore
        } else if (DDBItem.EQUIPMENT_TRINKET.includes(this.ddbName)) {
          this.documentType = "equipment";
          this.systemType.value = "trinket";
          this.parsingType = "wondrous";
          this.overrides.ddbType = this.ddbDefinition.subType;
        } else {
          this.#getLootType(this.ddbDefinition.subType);
        }
      }
    }
  }


  /**
   * Gear DICTIONARY.equipment lists as loot: by DDB's name, so a character's rename does not retype
   * it, and the 2024 names only on a 2024 core printing.
   */
  #isListedLoot(): boolean {
    if (DDBItem.LOOT_ITEM.includes(this.ddbName)) return true;
    return DICTIONARY.equipment.LOOT_ITEM_2024.includes(this.ddbName)
      && this.ddbDefinition.sources.some((source) => DICTIONARY.source.is2024.includes(source.sourceId));
  }

  #getLootType(typeHint: string | null) {
    this.overrides.ddbType = typeHint ?? this.ddbDefinition.subType;
    this.parsingType = "loot";
    this.documentType = "loot";

    if (this.isContainer
      || (!DDBItem.NON_CONTAINERS.includes(this.rawDDBName) && (["Mount", "Vehicle"].includes(this.ddbDefinition.subType ?? "")
      || ["Vehicle", "Mount"].includes(typeHint ?? "")))
    ) {
      this.overrides.ddbType = typeHint;
      this.documentType = "container";
      return;
    } else if (this.ddbName.startsWith("Lantern,")
      || ["Lamp", "Healer's Kit"].includes(this.ddbName)
    ) {
      this.documentType = "consumable";
      this.systemType.value = "trinket";
      return;
    } else if (["Waterskin"].includes(this.ddbName)) {
      this.documentType = "consumable";
      this.systemType.value = "food";
      return;
    } else if (this.ddbName.startsWith("Spell Scroll:")) {
      this.documentType = "consumable";
      this.systemType.value = "scroll";
      this.parsingType = "scroll";
      return;
    }

    // a listed loot item stays loot whatever DDB's tags say (the 2024 Paper is tagged "Consumable")
    let itemType: T5eInventoryTypes = (this.#isListedLoot() ? [] : this.itemTagTypes)
      .map((itemType) => {
        if (itemType === "container") return "container";
        if (itemType === "consumable") return "consumable";
        return DICTIONARY.types.full.find((t) => t.indexOf(itemType) !== -1 || itemType.indexOf(t) !== -1);
      })
      .reduce(
        (itemType, currentType) => (currentType !== undefined && itemType === undefined ? currentType : itemType),
        undefined,
      ) as T5eInventoryTypes;

    if (!itemType && this.ddbDefinition.type === "Gear"
      && ["Adventuring Gear"].includes(this.ddbDefinition.subType ?? "")
      && !this.#isListedLoot()
    ) {
      // && data.definition.subType === "Adventuring Gear"
      // && data.definition.tags.includes('Utility')
      // && ((data.definition.tags.includes('Damage')
      // && data.definition.tags.includes('Combat'))
      // || data.definition.tags.includes('Healing'));
      itemType = "consumable";
    }

    if (itemType) {
      this.documentType = itemType;
      if (itemType === "consumable") {
        // DDB's own name: a character import's nickname must not change the type
        if (this.ddbName.includes("vial") || this.ddbName.includes("flask")
          || DDBItem.VIAL_GEAR.includes(this.ddbName)
        ) {
          this.systemType.value = "potion";
        } else if (this.ddbName.startsWith("Ration") || this.ddbName.startsWith("Feed")) {
          // a mount's Feed ("Feed (per day)", "Feed per day") is food, as the official 2014 item
          this.systemType.value = "food";
        } else if (this.ddbDefinition.magic) {
          this.systemType.value = "wondrous";
        } else {
          this.systemType.value = "trinket";
        }
      }
    }

    if (this.documentType === "loot") {
      const lookup = DDBItem.LOOT_TYPES[typeHint ?? ""]
        ?? DDBItem.LOOT_TYPES[this.ddbDefinition.subType ?? ""];
      if (lookup) this.systemType.value = lookup;
      else {
        logger.warn(`Failed to find loot type for ${this.ddbDefinition.name}, this is unlikely to be a problem`, {
          this: this,
          itemType,
          lookup,
        });
      }
    }
  }

  #fallbackType() {
    if (this.rawDDBName.includes(" Ring") || this.rawDDBName.startsWith("Ring ")) {
      this.documentType = "equipment";
      this.systemType.value = "ring";
      this.overrides.armorType = "ring";
      this.parsingType = "wondrous";
      this.overrides.ddbType = "Ring";
    } else if (this.ddbDefinition.subType) {
      this.#getLootType(this.ddbDefinition.subType);
    } else {
      this.#getLootType("Miscellaneous");
    }
  }

  /**
   * A poison's dnd5e subtype (contact, ingested, inhaled or injury): from the 2014 name's suffix
   * ("Drow Poison (Injury)", the first of "(Ingested or Injury)"), otherwise the first one the text
   * names (the 2024 records drop the suffix). Empty for a poison that names none (Basic Poison, drugs).
   */
  static poisonSubtype(name: string, description: string): string {
    const subtypes = Object.keys(CONFIG.DND5E.consumableTypes?.poison?.subtypes ?? {});
    if (subtypes.length === 0) return "";
    const pattern = new RegExp(`\\b(${subtypes.join("|")})\\b`, "i");
    const suffix = name.match(/\(([^)]*)\)\s*$/)?.[1].match(pattern);
    const match = suffix ?? utils.stripHtml(description).match(pattern);
    return match ? match[1].toLowerCase() : "";
  }

  #determineOtherGearType() {
    switch (this.ddbDefinition.gearTypeId) {
      case 1:
        this.#determineOtherGearTypeIdOneType();
        break;
      case 4:
        this.#getLootType("Mount");
        break;
      case 5:
        this.documentType = "consumable";
        this.systemType.value = "poison";
        // DDB's own name: a nickname would drop the "(Inhaled)" style suffix
        this.systemType.subtype = DDBItem.poisonSubtype(this.ddbName, this.ddbDefinition.description ?? "");
        this.parsingType = "consumable";
        this.overrides.ddbType = "Poison";
        break;
      case 6:
        this.documentType = "consumable";
        this.systemType.value = "potion";
        this.parsingType = "consumable";
        this.overrides.ddbType = "Potion";
        break;
      case 11:
        this.documentType = "tool";
        this.parsingType = "tool";
        this.overrides.ddbType = "Tool";
        break;
      case 12:
      case 17:
      case 19:
        this.#getLootType("Vehicle");
        break;
      case 16:
        this.#getLootType("Equipment Pack");
        break;
      case 18:
        // Change to parseGemstone (consummable) ?
        this.#getLootType("Gemstone");
        break;
      default:
        this.#fallbackType();
        logger.warn("Other Gear type missing from " + this.ddbDefinition.name, this.ddbItem);
    }
  }


  #determineType() {
    if (!this.ddbDefinition.filterType) {
      // a custom item named, or renamed, after its spell is a scroll
      if ([this.rawDDBName, this.ddbDefinition.name].some((name) => name.startsWith("Spell Scroll:"))) {
        this.documentType = "consumable";
        this.systemType.value = "scroll";
        this.parsingType = "scroll";
      } else {
        this.documentType = "loot";
        this.parsingType = "custom";
      }
      this.overrides.ddbType = "Custom Item";
      this.overrides.custom = true;
      return;
    }

    switch (this.ddbDefinition.filterType) {
      case "Weapon": {
        if (this.ddbDefinition.type === "Ammunition" || this.ddbDefinition.subType === "Ammunition") {
          this.documentType = "consumable";
          this.systemType.value = "ammo";
          this.parsingType = "ammunition";
        } else {
          this.documentType = "weapon";
          this.systemType.value = this.#getWeaponType();
          this.parsingType = "weapon";
        }
        break;
      }
      case "Armor":
        this.documentType = "equipment";
        this.systemType.value = this.#getArmorType();
        this.parsingType = "armor";
        break;
      case "Ring": {
        this.documentType = "equipment";
        this.systemType.value = "ring";
        this.overrides.armorType = "ring";
        this.parsingType = "wondrous";
        break;
      }
      case "Wondrous item": {
        if ([
          "bead of",
          "dust of",
          "elemental gem",
        ].some((consumablePrefix) => this.rawDDBName.toLowerCase().startsWith(consumablePrefix.toLowerCase()))) {
          this.documentType = "consumable";
          this.systemType.value = "wondrous";
          this.parsingType = "consumable";
          this.overrides.ddbType = this.ddbDefinition.type;
        } else if (this.isTattoo) {
          this.overrides.ddbType = "Tattoo";
          const type = this.tattooType
            ? "dnd-tashas-cauldron.tattoo"
            : this.isContainer
              ? "container"
              : this.isSpellwrought ? "consumable" : "equipment";
          // in this instance we know tashsa's is valid
          this.documentType = type as T5eInventoryTypes;
          this.parsingType = "wondrous";
          if (this.isSpellwrought) {
            this.systemType.value = "tattoo";
            this.addMagical = true;
          }
          if (this.tattooType) {
            this.systemType.value = this.isSpellwrought
              ? "spellwrought"
              : "permanent";
            this.addMagical = true;
          }
        } else if (this.isContainer) {
          this.documentType = "container";
          this.parsingType = "wondrous";
        } else if (this.isMealTag) {
          this.documentType = "consumable";
          this.systemType.value = "food";
          this.parsingType = "consumable";
        } else if (this.isConsumable) {
          // console.error(`Consumable: ${this.ddbDefinition.name}`);
          this.documentType = "consumable";
          this.systemType.value = "wondrous";
          this.parsingType = "consumable";
          this.overrides.ddbType = this.ddbDefinition.type;
        } else if (this.isPotion) {
          this.documentType = "consumable";
          this.systemType.value = "potion";
          this.parsingType = "consumable";
          this.overrides.ddbType = this.ddbDefinition.type;
        } else {
          this.documentType = "equipment";
          this.systemType.value = "trinket";
          this.parsingType = "wondrous";
        }
        break;
      }
      case "Wand":
      case "Rod":
        this.documentType = "equipment";
        this.systemType.value = this.ddbDefinition.filterType.toLowerCase();
        this.parsingType = this.ddbDefinition.filterType.toLowerCase();
        this.overrides.ddbType = this.ddbDefinition.type;
        this.overrides.earlyProperties.add("foc");
        break;
      case "Scroll":
        this.documentType = "consumable";
        this.systemType.value = this.ddbDefinition.filterType.toLowerCase();
        this.parsingType = "scroll";
        this.overrides.ddbType = this.ddbDefinition.type;
        break;
      case "Staff":
        this.documentType = "weapon";
        this.systemType.value = this.#getWeaponType();
        this.parsingType = "staff";
        this.overrides.earlyProperties.add("foc");
        break;
      case "Potion":
        this.documentType = "consumable";
        this.systemType.value = "potion";
        this.parsingType = "consumable";
        this.overrides.ddbType = this.ddbDefinition.type;
        break;
      case "Other Gear":
        this.#determineOtherGearType();
        break;
      default:
        logger.warn(`Item filterType not implemented for ${this.ddbDefinition.name}`, { DDBItem: this });
        break;
    }

  }

  #getWarlockFeatures(): string[] {
    // Some features, notably hexblade abilities we scrape out here
    const warlockFeatures = this.ddbData.character.characterValues
      .filter(
        (characterValue) =>
          characterValue.value
          && characterValue.valueId == this.ddbItem.id
          && DICTIONARY.actor.characterValuesLookup.some(
            (entry) => entry.typeId == characterValue.typeId,
          ),
      )
      .map(
        (characterValue) =>
          // the filter above guarantees a matching lookup entry exists
          DICTIONARY.actor.characterValuesLookup.find(
            (entry) => entry.typeId == characterValue.typeId,
          )!.name,
      );

    // Any Pact Weapon Features
    const pactFeatures = (this.ddbData.character.options.class ?? [])
      .filter(
        (option) =>
          warlockFeatures.includes("pactWeapon")
          && option.definition.name
          && DICTIONARY.actor.pactFeatures.includes(option.definition.name),
      )
      .map((option) => option.definition.name);

    const features = warlockFeatures.concat(pactFeatures);
    return features;
  }

  isMartialArtists(): boolean {
    return this.ddbData.character.classes.some((cls) => cls.classFeatures.some((feature) => feature.definition.name === "Martial Arts"));
  }

  #getMonkFeatures(): string[] {
    const kenseiWeapon = DDBModifiers.getChosenClassModifiers(this.ddbData).some((mod) =>
      mod.friendlySubtypeName === this.ddbDefinition.type
      && mod.type === "kensei",
    );

    const monkWeapon = DDBModifiers.getChosenClassModifiers(this.ddbData).some((mod) =>
      mod.friendlySubtypeName === this.ddbDefinition.type
      && mod.type == "monk-weapon",
    ) || (this.ddbDefinition.isMonkWeapon && this.isMartialArtists());

    const features = [];

    if (kenseiWeapon) features.push("kenseiWeapon");
    if (monkWeapon) features.push("monkWeapon");

    return features;
  }

  /**
   * Overkill (Gunslinger 11)
   * @param {IDDBClass[] | null | undefined} classes the character's classes
   * @returns {boolean} true if the character has the feature at the required level
   */
  static hasOverkill(classes: IDDBClass[] | null | undefined): boolean {
    return (classes ?? []).some((cls) =>
      cls.definition?.name === "Gunslinger"
      && (cls.classFeatures ?? []).some((feature) =>
        feature.definition.name === "Overkill"
        && cls.level >= (feature.definition.requiredLevel ?? 0)),
    );
  }

  #getGunslingerFeatures(): string[] {
    return DDBItem.hasOverkill(this.ddbData.character?.classes) ? ["overkill"] : [];
  }

  /**
   * Critical Shot (Gunslinger 2)
   * @param {IDDBClass[] | null | undefined} classes the character's classes
   * @returns {number | null} the critical hit threshold, or null without the feature
   */
  static getCriticalShotThreshold(classes: IDDBClass[] | null | undefined): number | null {
    for (const cls of classes ?? []) {
      if (cls.definition?.name !== "Gunslinger") continue;
      const feature = (cls.classFeatures ?? []).find((f) =>
        f.definition.name === "Critical Shot"
        && cls.level >= (f.definition.requiredLevel ?? 0),
      );
      if (feature?.levelScale?.fixedValue) return feature.levelScale.fixedValue;
    }
    return null;
  }

  #getMartialArtsDie(): IDDBItemMartialArtsDie {
    let result: IDDBItemMartialArtsDie = {
      diceCount: null,
      diceMultiplier: null,
      diceString: null,
      diceValue: null,
      fixedValue: null,
    };

    const die = this.ddbData.character.classes
      // is a martial artist
      .filter((cls) => cls.classFeatures.some((feature) => feature.definition.name === "Martial Arts"))
      // get class features
      .map((cls) => cls.classFeatures)
      .flat()
      // filter relevant features, those that are martial arts and have a levelscaling hd
      .filter((feature) => feature.definition.name === "Martial Arts" && feature.levelScale && feature.levelScale.dice)
      // get this dice object (the filter above guarantees levelScale.dice exists)
      .map((feature) => feature.levelScale!.dice!);

    if (die && die.length > 0) {
      result = die[0];
    }

    return result;
  }

  /**
   * Retrieves extra damage modifiers for weapon attacks based on provided restrictions.
   * e.g. Divine Smite
   * @param {Array} restrictions An array of restrictions to filter damage modifiers.
   * @returns {Array} An array of damage modifiers, each represented as a tuple
   *                  [diceString or value, subType]. If no matching die or value is found,
   *                  returns [null, null].
   */
  #getExtraDamage(restrictions: string[]): [string | number | null, string | null][] {
    return DDBModifiers.filterBaseModifiers(this.ddbData, "damage", { restriction: restrictions }).map((mod) => {
      const die = mod.dice ? mod.dice : mod.die ? mod.die : undefined;
      if (die) {
        return [die.diceString, mod.subType];
      } else if (mod.value) {
        return [mod.value, mod.subType];
      } else {
        return [null, null];
      }
    });
  }

  #getClassFeatures() {
    const warlockFeatures = this.#getWarlockFeatures();
    const monkFeatures = this.#getMonkFeatures();
    const gunslingerFeatures = this.#getGunslingerFeatures();
    return warlockFeatures.concat(monkFeatures, gunslingerFeatures);
  }

  #generateItemFlags() {
    const grantedModifiers = this.ddbDefinition.grantedModifiers ?? (foundry.utils.getProperty(this.ddbItem, "grantedModifiers") as IDDBModifier[]) ?? [];
    this.flags = {
      damage: {
        parts: [],
      },
      // Some features, notably hexblade abilities we scrape out here
      classFeatures: this.#getClassFeatures(),
      martialArtsDie: this.#getMartialArtsDie(),
      maxMediumArmorDex: Math.max(
        ...DDBModifiers.filterBaseModifiers(this.ddbData, "set", { subType: "ac-max-dex-armored-modifier", includeExcludedEffects: true }).map((mod) => parseInt(String(mod.value))),
        ...DDBModifiers.filterModifiersOld(grantedModifiers, "set", "ac-max-dex-armored-modifier", ["", null]).map((mod) => parseInt(String(mod.value))),
        ...DDBModifiers.filterModifiersOld(grantedModifiers, "set", "ac-max-dex-modifier", ["", null]).map((mod) => parseInt(String(mod.value))),
        2,
      ),
      magicItemAttackInt:
        DDBModifiers.filterBaseModifiers(this.ddbData, "bonus", { subType: "magic-item-attack-with-intelligence" }).length > 0
        || DDBModifiers.filterBaseModifiers(this.ddbData, "replace-weapon-ability", { subType: "intelligence-score" }).length > 0,
    };

    if (this.flags.classFeatures.includes("Lifedrinker") && this.is2014) {
      this.flags.damage.parts.push(["@abilities.cha.mod", "necrotic"]);
    }

    // for melee attacks get extras
    if (this.ddbDefinition.attackType === 1) {
      // get improved divine smite etc for melee attacks
      const extraDamage = this.#getExtraDamage(["Melee Weapon Attacks"]);

      if (extraDamage.length > 0) {
        this.flags.damage.parts = this.flags.damage.parts.concat(extraDamage);
      }
      // do we have great weapon fighting? 2014 is a class option, 2024 a Fighting Style feat
      if (DDBDataUtils.hasCharacterFeat(this.ddbData, "Great Weapon Fighting")) {
        this.flags.classFeatures.push("greatWeaponFighting2024");
      } else if (DDBDataUtils.hasChosenCharacterOption(this.ddbData, "Great Weapon Fighting")) {
        this.flags.classFeatures.push("greatWeaponFighting");
      }
      // do we have two weapon fighting style?
      if (DDBDataUtils.hasChosenCharacterOption(this.ddbData, "Two-Weapon Fighting")) {
        this.flags.classFeatures.push("Two-Weapon Fighting");
      }
      if (DDBDataUtils.getCustomValueFromCharacter(this.ddbItem, this.raw?.character, 18)) {
        this.flags.classFeatures.push("OffHand");
      }
    }
    // ranged fighting style is added as a global modifier elsewhere
    // as is defensive style

    logger.debug(`Flags for ${this.ddbDefinition.name}`, { ddbItem: this.ddbItem, flags: this.flags });
  };


  async #prepare() {
    await this.loadEnricher();
    await this.#generateDataStub();
    this.#generateBaseItem();
    this.#generateActionData();
    this.#generateDamageParts();
  }

  #getDescription(): I5eItemDescription {
    const chatSnippet = this.ddbDefinition.snippet ? this.ddbDefinition.snippet : "";
    const chatAdd = utils.getSetting<boolean>("add-description-to-chat");

    const attunementText = this.ddbDefinition.canAttune && this.ddbDefinition.attunementDescription && this.ddbDefinition.attunementDescription !== ""
      ? `<div class="item-attunement"><i>(Requires attunement by a ${this.ddbDefinition.attunementDescription})</i></div>`
      : "";

    const valueDamageText = DDBReferenceLinker.parseDamageRolls({ text: this.ddbDefinition.description, document: this.data });
    const chatDamageText = chatAdd ? DDBReferenceLinker.parseDamageRolls({ text: chatSnippet, document: this.data }) : "";
    return {
      value: DDBReferenceLinker.parseTags(attunementText + valueDamageText),
      chat: chatAdd ? DDBReferenceLinker.parseTags(chatDamageText ?? "") : "",
    };
  }

  #generateQuantity() {
    this.data.system.quantity = this.ddbDefinition.quantity
      ? this.ddbDefinition.quantity
      : this.ddbItem.quantity
        ? this.ddbItem.quantity
        : 1;
  }

  #getSingleItemWeight(): I5eItemWeight {
    const bundleSize = this.ddbDefinition?.bundleSize ? this.ddbDefinition.bundleSize : 1;
    const totalWeight = this.ddbDefinition?.weight ? this.ddbDefinition.weight : 0;
    const weight = totalWeight / bundleSize;
    return {
      value: weight,
      units: "lb",
    };
  }

  #generateEquipped() {
    if (!("equipped" in this.data.system)) return;
    if (this.ddbDefinition.canEquip !== undefined && this.ddbDefinition.canEquip === true) {
      this.data.system.equipped = this.ddbItem.equipped;
    } else {
      this.data.system.equipped = false;
    }
  }

  /**
   * dnd5e 6.0 holds rarity as a set with no "varies" member. A DDB "Varies" family root gets the
   * tiers its description and its batch siblings name (the sheet then shows "Varies" and the
   * compendium browser matches every tier); "Unknown Rarity" and an unparseable "Varies" become an
   * empty set. The DDB label is kept on the dndbeyond flags either way so the rarity compendium
   * folders can still bucket those items.
   */
  #generateItemRarity() {
    const label = this.ddbDefinition.rarity;
    let rarities = ItemRarity.fromDDB(label, this.ddbDefinition.magic);
    if (rarities.length === 0 && label === "Varies") {
      // a character's nickname for a sibling tier replaces its definition's name
      const siblings = (this.ddbData?.character?.inventory ?? [])
        .map(({ definition }) => ({ name: definition.ddbName ?? definition.name, rarity: definition.rarity }));
      rarities = ItemRarity.forVaries(this.rawDDBName, this.ddbDefinition.description, siblings);
    }
    this.data.system.rarities = rarities;
    if (label) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.rarity", label);
    }
  }

  #getActivityRange(): I5eActivityRange {
    const range: I5eActivityRange = {
      value: this.ddbDefinition.range ? this.ddbDefinition.range : null,
      long: this.ddbDefinition.longRange ? this.ddbDefinition.longRange : null,
      units: (this.ddbDefinition.range || this.ddbDefinition.range) ? "ft" : "",
      special: "",
    };

    if (this.ddbDefinition.description.includes("touch")) {
      range.units = "touch";
    }

    const thrownRangeRegex = /(throw|thrown|throw this|throw it|throw the|throw a (?:\w+))( \w+| at a point)? (the|this|up to) (\d+) feet/ig;
    const match = thrownRangeRegex.exec(this.ddbDefinition.description);
    if (match) {
      range.value = match[4];
      range.units = "ft";
    }

    const canSeeWithinRegex = /creature( or object)? you can see within (\d+) feet/ig;
    const match2 = canSeeWithinRegex.exec(this.ddbDefinition.description);
    if (match2) {
      range.value = match2[2];
      range.units = "ft";
    }

    return range;
  }

  #getWeaponRange(): I5eWeaponRange {
    // sometimes reach weapons have their range set as 5. it's not clear why.
    const shortRange = this.ddbDefinition.range ? this.ddbDefinition.range : 5;
    const properties = this.data.system.properties as string[];
    const reach = properties.includes("rch") && this.ddbDefinition.range == 5 ? 5 : 0;
    return {
      value: shortRange + reach,
      long: (this.ddbDefinition.longRange && this.ddbDefinition.longRange != this.ddbDefinition.range)
        ? this.ddbDefinition.longRange + reach
        : null,
      units: "ft",
      reach: null,
    };
  }

  #getWeaponBehaviourRange(): I5eWeaponRange {
    // range: { value: null, long: null, units: '' },
    const weaponBehavior = this.ddbDefinition.weaponBehaviors[0];
    // reach is set, as in #getWeaponRange: with no reach key dnd5e's _migrateReach clears the
    // value of a melee weapon on create, so the stored range would differ from every other weapon's
    return {
      value: weaponBehavior?.range ?? 5,
      long: weaponBehavior?.longRange ?? 5,
      units: "ft",
      reach: null,
    };
  }

  #getMagicalBonus(returnZero = false): number | "" {
    const values = this.ddbDefinition.grantedModifiers
      .filter(
        (mod) => mod.type === "bonus" && mod.subType === "magic" && mod.value && mod.value !== 0 && Number.isInteger(mod.value),
      )
      .map((mod) => mod.value as number);
    if (values.length === 0 && ["weapon", "staff"].includes(this.parsingType ?? "")) {
      const ownBonus = this.#ownWeaponAttack.bonus;
      return ownBonus === 0 && !returnZero ? "" : ownBonus;
    }
    // Distinct values are alternatives, not a stack: a "Varies" record carries its +1/+2/+3 tiers
    // and a levelled weapon each level's bonus ("+2 instead of +1"), so the lowest is the one that
    // applies unconditionally. Repeats (Hazirawn's +1 and attuned +1) do add up.
    const bonus = values.length > 1 && new Set(values).size === values.length
      ? Math.min(...values)
      : values.reduce((prev, cur) => prev + cur, 0);
    return bonus === 0 && !returnZero ? "" : bonus;
  }

  /** The weapon's own magic given as weapon-attack modifiers, when it has no `bonus / magic`. */
  get #ownWeaponAttack(): ReturnType<typeof Effects.EffectGenerator.ownWeaponAttackModifiers> {
    const modifiers = this.ddbDefinition.grantedModifiers ?? [];
    if (modifiers.some((mod) => mod.type === "bonus" && mod.subType === "magic")) {
      return { bonus: 0, extraDamage: [], modifiers: [] };
    }
    return Effects.EffectGenerator.ownWeaponAttackModifiers(modifiers);
  }

  #getWeaponMagicalBonus(returnZero = false): number | "" {
    const bonus = this.#getMagicalBonus(returnZero);
    if (this.flags.classFeatures.includes("Improved Pact Weapon") && bonus === 0) {
      return 1;
    } else {
      return bonus;
    }
  };

  #getMagicalArmorBonus(): number {
    const bonus = this.ddbDefinition.grantedModifiers
      .filter(
        (mod) => mod.type === "bonus" && mod.subType === "armor-class" && mod.value && mod.value !== 0 && Number.isInteger(mod.value),
      )
      .reduce((prev, cur) => prev + (cur.value as number), 0);
    return bonus;
  }

  #generateBaseItem() {

    let baseItem;
    let toolType;

    // an enricher documentStub reshaping the document (e.g. a weapon DDB typed
    // as ammunition) knows the base item better than the DDB definition does
    if (this.systemType.baseItem) {
      baseItem = this.systemType.baseItem;
    } else if (this.ddbDefinition.filterType === "Weapon") {
      baseItem = weaponMaterialVariant(this.ddbDefinition.type)?.key
        ?? this.ddbDefinition.type?.toLowerCase().split(",").reverse().join("").replace(/\s/g, "");
    } else if (this.ddbDefinition.filterType === "Armor" && this.ddbDefinition.baseArmorName) {
      // dnd5e's armorIds key for DDB's "Studded Leather" is "studded", not the squashed name
      const armorProficiency = DICTIONARY.actor.proficiencies.find((prof) =>
        prof.type === "Armor" && prof.foundryValue && prof.name === this.ddbDefinition.baseArmorName,
      );
      baseItem = armorProficiency?.foundryValue
        ?? this.ddbDefinition.baseArmorName.toLowerCase().split(",").reverse().join("").replace(/\s/g, "");
    } else if (this.ddbDefinition.filterType === "Other Gear"
      && ((this.ddbDefinition.gearTypeId === 1 && this.ddbDefinition.subType === "Tool")
        || (this.ddbDefinition.gearTypeId === 11))) {
      const toolProficiencies = DICTIONARY.actor.proficiencies
        .filter((prof) => prof.type === "Tool")
        .map((prof) => {
          return prof;
        });

      const baseTool = toolProficiencies.find((allProf) => allProf.name.toLowerCase() === this.rawDDBName.toLowerCase());
      if (baseTool) {
        baseItem = DDBToolProficiencies.getToolKey(baseTool);
        toolType = baseTool.toolType;
      }
    } else if (this.ddbDefinition.filterType === "Staff") {
      baseItem = "quarterstaff";
    }


    if (baseItem) foundry.utils.setProperty(this.data, "system.type.baseItem", baseItem);
    if (baseItem && this.data.type === "tool") this.actionData.associatedToolsOrAbilities.push(baseItem);
    if (toolType) {
      foundry.utils.setProperty(this.data, "system.type.value", toolType);
    }

  }

  #generateProficient() {
    if (!("proficient" in this.data.system)) return;
    if (this.characterProficiencies.some((proficiency) =>
      proficiency.name === this.ddbDefinition.type
      || proficiency.name === this.ddbDefinition.baseArmorName)
    ) {
      this.data.system.proficient = true;
    }
  }

  #generateDamageParts() {
    switch (this.parsingType) {
      case "ammunition": {
        this.#generateAmmunitionDamage();
        break;
      }
      case "staff": {
        this.#generateStaffDamageParts();
        break;
      }
      case "weapon": {
        this.#generateWeaponDamageParts();
        break;
      }
      default: {
        this.#generateGrantedModifiersDamageParts();
      }
    }
  }

  #generateExtraProperties() {
    if (this.ddbName.includes("Adamantine")) {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, "ada");
    }
    // the 2024 Silvered Weapon family ("Silvered Longsword") is the catalogue weapon with DDB's magic
    // flag but no Silvered property; ammunition takes it too. Silver ammunition records of their own
    // ("Arrows, Silver", "Bullets, Silver (Firearm)") lack it as well.
    const isAmmo = this.data.type === "consumable" && this.systemType.value === "ammo";
    const silverable = this.data.type === "weapon" || isAmmo;
    const silverAmmo = isAmmo && (/, Silver\b/).test(this.ddbName);
    if (silverable && (this.ddbName.startsWith("Silvered ") || silverAmmo)) {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, "sil");
    }
  }

  #generateMagicalBonus() {
    this.actionData.magicBonus.null = this.#getMagicalBonus();
    this.actionData.magicBonus.zero = this.#getMagicalBonus(true) as number;
    switch (this.parsingType) {
      case "armor": {
        const magicBonus = this.#getMagicalArmorBonus();
        if (magicBonus > 0) {
          foundry.utils.setProperty(this.data, "system.armor.magicalBonus", magicBonus);
          this.addMagical = true;
        }
        break;
      }
      case "staff":
      case "ammunition": {
        if (this.actionData.magicBonus.zero > 0) {
          this.addMagical = true;
          foundry.utils.setProperty(this.data, "system.magicalBonus", this.actionData.magicBonus.zero);
        }
        break;
      }
      case "weapon": {
        const magicalBonus = this.#getWeaponMagicalBonus(true) as number;
        this.actionData.magicBonus.zero = magicalBonus;
        if (magicalBonus > 0) {
          foundry.utils.setProperty(this.data, "system.magicalBonus", magicalBonus);
          this.addMagical = true;
          // dnd5e only applies system.magicalBonus to a weapon's *base* damage
          // part, and a firearm deliberately has none, so fold it into the
          // part the activity actually rolls. It is a reference rather than
          // the number so an enchantment raising the bonus (Magic Weapon) is
          // rolled too. Known limitation: unlike dnd5e's own handling this
          // isn't gated on `magicAvailable`, so an unattuned magical firearm
          // still adds it to damage. Attack rolls are unaffected, they read
          // system.magicalBonus directly.
          if (this.isFirearm && this.damageParts.length > 0) {
            const damagePart = this.damageParts[0];
            if (damagePart.custom?.enabled) {
              damagePart.custom.formula = `${damagePart.custom.formula} + ${DDBItem.MAGICAL_BONUS_REF}`;
            } else {
              damagePart.bonus = damagePart.bonus
                ? `${damagePart.bonus} + ${DDBItem.MAGICAL_BONUS_REF}`
                : DDBItem.MAGICAL_BONUS_REF;
            }
          }
        }
        break;
      }
      default: {
        if (this.actionData.magicBonus.zero > 0) {
          this.addMagical = true;
          if (!this.enricher.effects || this.enricher.effects.length === 0) {
            logger.error(`Magical Bonus detected, but not handled for ${this.name}`, {
              this: this,
            });
          }
        }
      }
    }
  }

  /**
   * Guess a dnd5e ammunition subtype from a weapon or ammunition name, for the
   * many DDB weapon types with no DICTIONARY.actor.proficiencies row. Texts are
   * tried in order, so pass the most specific signal (the DDB weapon type)
   * first. Returns null when nothing matches, which leaves the item as it is
   * today -- dnd5e then offers every ammunition on the sheet.
   */
  static inferAmmunitionType(...texts: (string | null | undefined)[]): string | null {
    for (const text of texts) {
      if (!text) continue;
      const match = DICTIONARY.weapon.ammunitionTypes.find((ammo) => ammo.pattern.test(text));
      if (match) return match.value;
    }
    return null;
  }

  /**
   * Publisher specific ammunition types (Mage Hand Press, Grim Hollow). These
   * are keyed off the DDB source category so nothing outside that publisher is
   * re-typed -- the DMG Shotgun keeps firearmBullet.
   */
  static getPublisherAmmunitionTypes(sourceCategoryId: number | null): IPublisherAmmunitionType[] {
    if (sourceCategoryId === DICTIONARY.sourceCategories.mageHandPress) return DICTIONARY.ammunition.mageHandPress;
    if (sourceCategoryId === DICTIONARY.sourceCategories.grimHollow) return DICTIONARY.ammunition.grimHollow;
    return [];
  }

  /**
   * Match an ammunition item name against the publisher table. Names are matched
   * as whole words anywhere in the name, since DDB ships count suffixes
   * ("Shells (10)") and prefixes ("Portable Cannonballs"), and the module may
   * append "(Legacy)". Word boundaries keep "Seashell" out.
   */
  static getPublisherAmmunitionTypeByName(name: string | null | undefined, sourceCategoryId: number | null): string | null {
    if (!name) return null;
    const lowerName = name.toLowerCase();
    const match = DDBItem.getPublisherAmmunitionTypes(sourceCategoryId).find((ammo) =>
      ammo.itemNames.some((itemName) => new RegExp(`\\b${itemName}\\b`, "i").test(lowerName)),
    );
    return match?.key ?? null;
  }

  /** Match a DDB weapon `type` against the publisher table. */
  static getPublisherAmmunitionTypeByWeapon(weaponType: string | null | undefined, sourceCategoryId: number | null): string | null {
    if (!weaponType) return null;
    const match = DDBItem.getPublisherAmmunitionTypes(sourceCategoryId).find((ammo) =>
      ammo.weaponTypes.some((type) => type.toLowerCase() === weaponType.toLowerCase()),
    );
    return match?.key ?? null;
  }

  static getRechargeFormula(description: string, maxCharges: number): string {
    if (description === "" || !description) {
      return `${maxCharges}`;
    }

    // "regains 1d6 + 4 expended charges", also unspaced ("1d4+1") and without "expended"
    // ("regains 1d6+1 charges")
    const chargeMatchFormula = /regains? (\d*d\d+(?:\s*\+\s*\d+)?) (?:of (?:its|their) )?(?:expended )?charges?/i;
    // a number of charges, not another property's "regains 10 hit points"
    const chargeMatchFixed = /regains? (\d+) (?:of (?:its|their) )?(?:expended )?charges?/i;
    const chargeMatchAll = /regains? all (?:of )?(?:its |their )?(?:expended )?charges/i;
    const chargeMatchLastDitch = /(\d*d\d+\s*\+\s*\d+)/i;
    const chargeNextDawn = /can't be used this way again until the next/i;

    const matchFormula = chargeMatchFormula.exec(description);
    const matchFixed = chargeMatchFixed.exec(description);
    const matchLastDitch = chargeMatchLastDitch.exec(description);

    // "regains all" only when it is the item's own recharge, not a later upgrade of it ("regains
    // 1d3 expended charges daily at dawn" ... "regains all expended charges instead")
    const matchAll = chargeMatchAll.exec(description);
    const firstOther = Math.min(...[matchFormula, matchFixed].map((m) => (m ? m.index : Infinity)));

    let match = String(maxCharges);
    if (matchAll && matchAll.index < firstOther) {
      match = String(maxCharges);
    } else if (matchFormula && matchFormula[1]) {
      match = String(matchFormula[1]);
    } else if (matchFixed && matchFixed[1]) {
      match = String(matchFixed[1]);
    } else if (matchLastDitch && matchLastDitch[1]) {
      match = String(matchLastDitch[1]);
    } else if (description.search(chargeNextDawn) !== -1) {
      match = String(maxCharges);
    }

    return `${match}`;
  }

  _getUses(): I5eSystemLimitedUses {
    const limitedUse = this.ddbItem.limitedUse;
    if (limitedUse !== undefined && limitedUse !== null && limitedUse.resetTypeDescription !== null) {
      const resetType = DICTIONARY.resets.find((reset) => reset.id == limitedUse.resetType);

      const recoveryFormula = DDBItem.getRechargeFormula(limitedUse.resetTypeDescription, limitedUse.maxUses);
      const recoveryIsMax = `${recoveryFormula}` === `${limitedUse.maxUses}`;

      const recovery: I5eSystemLimitedUsesRecovery[] = [];
      if (!resetType) {
        logger.warn(`Unknown reset type ${limitedUse.resetType} for ${this.ddbDefinition.name}`);
      } else if (!resetType.isCharges && resetType.value && ![""].includes(resetType.value)) {
        recovery.push({
          period: resetType.value,
          type: recoveryIsMax ? "recoverAll" : "formula",
          formula: recoveryIsMax ? "" : recoveryFormula,
        });
      }
      return {
        max: `${limitedUse.maxUses}`,
        spent: limitedUse.numberUsed ?? 0,
        recovery,
      };
    } else {
      return { spent: 0, max: null, recovery: [] };
    }
  }

  /**
   * "can't be used again until", "cannot use this property again until": a single property that
   * comes back with the reset, as opposed to charged items (matched separately) and wording like
   * "the magic ceases to function until you finish a Long Rest" that describes a running total.
   */
  static SINGLE_USE_PROPERTY = /(?:can't|cannot|may not) (?:be used|be activated|do so|use (?:it|this property|this feature|this ability|the \w+(?: \w+)?)) (?:this way |in this way )?again until (?:the next (?:dawn|dusk)|you finish a (?:short|long|short or long) rest)/i;

  /**
   * "(no Concentration required)", "doesn't require your Concentration", "without requiring
   * concentration" and similar, plus an item that concentrates on its own spell "so that you don't
   * have to" (DDB's text can space the apostrophe, "don' t"). Wording that only mentions
   * concentration ("provided you maintain concentration", "a spell you cast that requires
   * Concentration") must not match.
   */
  static NO_CONCENTRATION = /no concentration|(?:do(?:es)? ?n't|does not|do not|no longer) requires? (?:your )?concentration|without requiring (?:your )?concentration|requiring no concentration|concentration on (?:it|the spell|that spell),? so (?:that )?you (?:don' ?t|do not) have to/;

  /**
   * Does the item description say a spell it grants is cast without concentration?
   *
   * The check is per sentence so an item granting several spells only frees the one it names. A
   * matching sentence that names none of the item's other spells ("The spell is cast at level 5 and
   * doesn't require Concentration", "These spells do not require concentration") applies to every
   * spell the item grants. A sentence only likening an effect to the spell ("as if affected by the
   * calm emotions spell (no concentration required)") frees no cast of it.
   *
   * Tags are stripped by regex rather than utils.stripHtml so this runs without a DOM; block-level
   * closers become line breaks so separate paragraphs never read as one sentence.
   */
  static spellIgnoresConcentration(description: string, spellName: string, otherSpellNames: string[] = []): boolean {
    const text = description
      .replace(/<\/(?:p|li|div|tr|td|th|h\d)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&rsquo;|&#8217;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replaceAll("’", "'")
      .toLowerCase();

    // DDB and the importer can suffix names, e.g. "Bless (Legacy)"
    const normalizeName = (name: string) => name.replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase();
    const name = normalizeName(spellName);
    const others = otherSpellNames.map(normalizeName).filter((other) => other !== "" && other !== name);

    return text
      .split(/[.!?\n]/)
      .filter((sentence) => DDBItem.NO_CONCENTRATION.test(sentence) && !(/\bas if (?:you were |it were |they were )?(?:affected by|under)\b/).test(sentence))
      .some((sentence) => (name !== "" && sentence.includes(name))
        || !others.some((other) => sentence.includes(other)));
  }

  /**
   * The description flattened for the use readers: tags out, curly apostrophes and DDB's stray
   * non-breaking spaces ("a&nbsp;<span class="No-Break">long rest") made plain. The readers only
   * look for phrases, so a tag becomes a space rather than being joined to its neighbours.
   */
  static normalizeUseText(description: string): string {
    return description.replace(/<[^>]+>/g, " ").replaceAll("’", "'").replace(/&nbsp;|\u00a0/g, " ").replace(/ {2,}/g, " ");
  }

  /** Spelled-out counts item text uses for charges and uses ("can be used ten times"). */
  static CHARGE_COUNT_WORDS: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
    eighteen: 18, nineteen: 19, twenty: 20,
  };

  /**
   * Whether the text lets extra charges raise a spell's level: "for each additional charge you
   * expend", "the number of charges determining the level of the spell" (Bauble of True Blood), or
   * "1 charge per spell level" (Wand of Stars).
   */
  static textScalesSpellCharges(description: string): boolean {
    return (/each (?:additional )?charge you expend|number of charges (?:you expend )?determin|\b(?:1|one) charge per (?:spell )?level/i).test(description ?? "");
  }

  /**
   * Whether the text gives the item a charge pool of a stated size ("has 7 charges", "can hold up to
   * five charges", "starts with 3 charges"); "has no charges" and "has 0 charges" do not.
   */
  static textStatesChargePool(description: string): boolean {
    const count = "(?:[1-9]\\d*|" + Object.keys(DDBItem.CHARGE_COUNT_WORDS).join("|") + ")";
    return new RegExp(`\\b(?:has|have|hold|starts? with)\\s+(?:up to\\s+|a total of\\s+)?${count}\\s+charges\\b`, "i")
      .test(DDBItem.normalizeUseText(description ?? ""));
  }

  /**
   * The charge or use count an item's text states: "has 10 charges", "expend 1 of its 10 charges",
   * "have a total of 7 charges", "the staff gains 8 charges", "can hold up to 3 charges", "can have
   * up to 4", "starts with 10 charges", "a full energy cell gives the pistol 10 charges", and "can be
   * used ten times", in digits or words. "Once the pistol has 0 charges" is the empty state, not the
   * count. Null when the text names none.
   */
  static textChargeCount(description: string): number | null {
    const text = DDBItem.normalizeUseText(description ?? "");
    const count = "(\\d+|" + Object.keys(DDBItem.CHARGE_COUNT_WORDS).join("|") + ")";
    const counts = (pattern: string) => [...text.matchAll(new RegExp(pattern, "gi"))]
      .map((match) => DDBItem.CHARGE_COUNT_WORDS[match[1].toLowerCase()] ?? parseInt(match[1]))
      .filter((value) => value > 0);
    // a gain ("the rod gains 2 charges") is a fallback: the capacity may follow it
    return counts(`\\b(?:has|have|hold|of its|starts? with|gives (?:the [\\w'-]+|it))(?: up to| a total of)? ${count} charges`)[0]
      ?? counts(`\\bgains? ${count} charges`)[0]
      ?? counts(`can be used ${count} times`)[0]
      ?? null;
  }

  static getMagicItemResetType(description: string): TLimitedUsePeriod | null {
    let resetType: TLimitedUsePeriod | null = null;
    const normalizedDescription = DDBItem.normalizeUseText(description);

    // "regains 1d6 + 4 expended charges daily at dawn", also a singular charge, a plural "regain",
    // "all charges", "each night" / "every day", a comma before the time and no "expended"
    const chargeMatchFormula = /(?:expended|regains? (?:all|[\dd\s+]+)) charges?,? (?:(?:each|every) (?:day|night|morning|evening)|\w+),? at (\w+)/i;
    const usedAgainFormula = /(?:until|when) you (?:take|finish) a (short|long|short or long) rest/i;
    // "can't be used again", "can't use it / do so / be activated again", "can't be used to cast
    // this spell / it again" until the next dawn
    const chargeNextDawnFormula = /(?:can't|cannot|may not) (?:be used(?: to cast (?:it|this spell|that spell|the spell))?|be activated|do so|use (?:it|this property|this feature|this ability)) (?:this way |in this way )?again until the next (dawn|dusk)/i;

    // "regain all expended charges at dawn", with no "daily" before the time
    const chargeAtFormula = /(?:expended|regains? (?:all|[\dd\s+]+)) charges?,? at (dawn|dusk|sunset)/i;
    const chargeMatch = chargeMatchFormula.exec(normalizedDescription) ?? chargeAtFormula.exec(normalizedDescription);
    const untilMatch = usedAgainFormula.exec(normalizedDescription);
    const dawnMatch = chargeNextDawnFormula.exec(normalizedDescription);

    if (chargeMatch && chargeMatch[1] && ["dawn", "dusk"].includes(chargeMatch[1].toLowerCase())) {
      resetType = chargeMatch[1].toLowerCase() as TLimitedUsePeriod;
    } else if (chargeMatch && chargeMatch[1] && ["sunset"].includes(chargeMatch[1].toLowerCase())) {
      resetType = "dusk";
    } else if (dawnMatch && dawnMatch[1]) {
      resetType = dawnMatch[1].toLowerCase() as TLimitedUsePeriod;
    } else if (chargeMatch && chargeMatch[1]) {
      resetType = "day";
    } else if (untilMatch && untilMatch[1]) {
      resetType = untilMatch[1].toLowerCase().startsWith("short") ? "sr" : "lr";
    }

    // console.warn("reset type", {
    //   chargeMatch,
    //   untilMatch,
    //   dawnMatch,
    //   description,
    //   resetType,
    // });

    return resetType;
  }

  _getCompendiumUses(defaultMax: string | null = null): I5eSystemLimitedUses {
    if (!this.isMuncher) return { spent: 0, max: null, recovery: [] };
    return this._getTextUses(defaultMax);
  }

  /**
   * The item's uses as its text (and DDB's munch data) state them: the munch's pool, which a
   * character import also falls back to when DDB sends the item no `limitedUse`.
   */
  _getTextUses(defaultMax: string | null = null): I5eSystemLimitedUses {
    // Multi-stage items repeat every lower stage's text, so the whole-description scan below
    // always reports the dormant numbers. Resolve the named stage first where one applies.
    const stagedUses = Vestige.getStageUses(this.ddbName, this.ddbDefinition.description, DDBItem);
    if (stagedUses) {
      this.actionData.consumptionValue = 1;
      return stagedUses;
    }

    const textCount = DDBItem.textChargeCount(this.ddbItem.definition.description);
    const resetType = DDBItem.getMagicItemResetType(this.ddbItem.definition.description);
    // Items with one property per reset ("Once you use the pearl, it can't be used again until
    // the next dawn") name no charges; the character path gets that from DDB's limitedUse, the
    // compendium path has only the text. One use per reset matches the official compendia.
    const singleUse = !textCount && resetType && !["", "charges"].includes(resetType)
      && DDBItem.SINGLE_USE_PROPERTY.test(DDBItem.normalizeUseText(this.ddbItem.definition.description));
    // DDB's own limitedUse (the munch's `extra` data) fills what the text does not say: the count
    // for "can be used 10 times" or a count only in a table, the reset for "has 4 charges" with
    // the recharge in another sentence. The text wins where both speak.
    const ddbLimitedUse = this.ddbItem.limitedUse;
    const ddbMax = ddbLimitedUse?.maxUses && Number.isInteger(ddbLimitedUse.maxUses) && ddbLimitedUse.maxUses > 0
      ? ddbLimitedUse.maxUses
      : null;
    // "Consumable" and "Other" are charges with no reset
    const ddbReset = DICTIONARY.resets.find((reset) => reset.id == ddbLimitedUse?.resetType);
    const ddbResetType = ddbReset && !ddbReset.isCharges && ddbReset.value ? ddbReset.value : null;
    const textMax = textCount ?? (singleUse ? 1 : null);
    const limitedUse = {
      maxUses: textMax ?? ddbMax,
      numberUsed: 0,
      resetType: resetType ?? ddbResetType,
      resetTypeDescription: this.ddbItem.definition.description,
    };

    if (limitedUse.maxUses) {
      // a single use comes back whole; the formula reader would otherwise take any dice in the
      // text ("regain 4d4 + 4 hit points") for a recharge
      const recoveryFormula = limitedUse.maxUses === 1
        ? "1"
        : DDBItem.getRechargeFormula(this.ddbItem.definition.description, limitedUse.maxUses);
      const recoveryIsMax = `${recoveryFormula}` === `${limitedUse.maxUses}`;

      const recovery: I5eSystemLimitedUsesRecovery[] = [];
      if (limitedUse.resetType && !["", "charges"].includes(limitedUse.resetType)) {
        recovery.push({
          period: limitedUse.resetType,
          type: recoveryIsMax ? "recoverAll" : "formula",
          formula: recoveryIsMax ? "" : recoveryFormula,
        });
      }
      this.actionData.consumptionValue = 1;

      return {
        max: `${limitedUse.maxUses}`,
        // party-inventory imports carry the expended count; item enrichers read it back through
        // the document's spent (_ItemActivities.itemUses), so it must not be flattened to 0 here
        spent: this.ddbItem.chargesUsed ?? 0,
        recovery,
      };
    } else {
      return { spent: null, max: defaultMax, recovery: [] };
    }
  }

  // { value: "recoverAll", label: game.i18n.localize("DND5E.USES.Recovery.Type.RecoverAll") },
  // { value: "loseAll", label: game.i18n.localize("DND5E.USES.Recovery.Type.LoseAll") },
  // { value: "formula", label: game.i18n.localize("DND5E.USES.Recovery.Type.Formula") }
  _generateUses(defaultMax: string | null = null) {
    if (!("uses" in this.data.system)) return;
    this.data.system.uses = this.isMuncher
      ? this._getCompendiumUses(defaultMax)
      : this._getUses();
    // DDB sends some items no limitedUse (every item of a book whose munch data is empty), so a
    // character import takes the munch's pool from the text; #dropUnspentTextUses removes it again
    // when nothing on the item spends it
    if (!this.isMuncher && !this.data.system.uses.max && !this.ddbItem.limitedUse?.maxUses) {
      const textUses = this._getTextUses();
      if (textUses.max) {
        this.data.system.uses = textUses;
        this.#textUsesMax = String(textUses.max);
      }
    }

    if (!this.data.system.uses.max || this.data.system.uses.max === "") {
      this.data.system.uses.spent = null;
    }
  }

  _generateConsumableUses() {
    if (!("uses" in this.data.system)) return;
    this.actionData.consumptionValue = 1;
    if (this.ddbItem.limitedUse) {
      this._generateUses("1");
    } else {
      // default
      this.data.system.uses = {
        spent: 0,
        max: "1",
        recovery: [],
        autoDestroy: true,
      };
    }
    // trinkets are reusable gear unless DDB tags them "Consumable" (Candle, Chalk, Ink) or
    // "Explosives" (Bomb, grenades, gunpowder), or the dictionary lists them as used up (Insect
    // Repellent, Tej)
    const spentTrinket = this.systemType.value === "trinket" && !this.ddbDefinition.magic
      && (this.ddbDefinition.tags.includes("Consumable") || this.ddbDefinition.tags.includes("Explosives")
        || DDBItem.SPENT_TRINKETS.includes(this.rawDDBName));
    const autoDestroyValue = !["wand", "trinket", "ring", "wondrous"].includes(this.systemType.value ?? "")
      || this.isSpellwrought || spentTrinket;
    foundry.utils.setProperty(this.data, "system.uses.autoDestroy", autoDestroyValue);
  }

  targetsCreature(text: string = this.ddbDefinition.description): boolean {
    const creature = /You touch (?:a|one) (?:willing |living )?creature|affecting one creature|creature you touch|a creature you|creature( that)? you can see|interrupt a creature|would strike a creature|creature of your choice|creature or object within range|cause a creature|creature must be within range|a creature in range|each creature within/gi;
    const creaturesRange = /(humanoid|monster|creature|target|beast)(s)? (or loose object )?(of your choice )?(that )?(you can see )?within range/gi;
    const targets = /attack against the target|at a target in range/gi;
    return !!(text.match(creature)
      || text.match(creaturesRange)
      || text.match(targets));
  }


  /**
   * The labelled sections of this item's description that each name a save, memoised.
   *
   * A multi-mode item ("Acid Jet.", "Frost Shot.") gets one activity per section, so the primary
   * activity must read only the FIRST section rather than the whole description - otherwise it
   * claims every mode's damage and area.
   */
  get multiSaveSections(): { slice: ISectionSlice; save: IParsedSave }[] {
    this.#multiSaveSections ??= this._saveBearingSections(this.ddbDefinition.description ?? "");
    return this.#multiSaveSections;
  }

  /**
   * Does the primary activity describe the FIRST labelled section, or something else entirely?
   *
   * On a wondrous item or a potion the primary activity is the save `parseSaveFromDescription`
   * found, which is the first section's - so scoping its damage, area and name to that section
   * keeps it honest. On a weapon the primary is the weapon attack, so every section is an extra
   * and the item's own damage and target must be left alone. This mirrors the ordering in
   * `_getActivitiesType`, which cannot be called speculatively because it has side effects.
   */
  get #primaryIsFirstSection(): boolean {
    if (this.multiSaveSections.length === 0) return false;
    if (this.documentType === "container") return false;
    if (["tool", "weapon", "staff"].includes(this.parsingType ?? "")) return false;
    return Boolean(this.actionData.save);
  }

  /** The name the primary activity takes on a multi-mode item, or null to leave it unnamed. */
  get #primaryActivityName(): string | null {
    if (!this.#primaryIsFirstSection) return null;
    return DDBActivityFactoryMixin.multiSaveActivityName(this.multiSaveSections[0].slice.rawLabel) || null;
  }

  /**
   * On a multi-mode item the primary describes the first section, so it needs that section's text
   * for the same reason its siblings do - dnd5e falls back to the whole item description, which
   * on this item describes every other mode too.
   */
  get #primaryActivityOptions(): IDDBActivityBuild {
    const outcome = this.#primarySaveOutcome;
    const options: IDDBActivityBuild = {};
    if (outcome?.onSave) options.onSave = outcome.onSave;
    if (outcome?.damageParts) options.damageParts = outcome.damageParts;
    if (!this.#primaryIsFirstSection) {
      const flatTarget = this.#flatPrimaryTarget;
      return flatTarget ? { ...options, targetOverride: flatTarget } : options;
    }
    return { ...options, data: { description: { value: this.multiSaveSections[0].slice.section } } };
  }

  /**
   * Half-damage wordings items use beyond `DDBDescriptions.halfOnSuccess`: "A successful DC 12 Dexterity
   * saving throw halves the damage", "taking half damage from the explosion on a success", "or half that
   * much damage on a successful one", "On a successful save, a creature takes half as much poison and
   * psychic damage".
   */
  static ITEM_HALF_ON_SUCCESS = /\ba successful [^.]{0,60}?saving throw halves (?:the|this|that) damage\b|\btaking half (?:the )?damage\b[^.]{0,40}?\bon a success|\b(?:(?:or|and|takes?) half (?:as|that) much(?: damage)?|half (?:as|that) much (?:[a-z]+ )?damage)[^.]{0,20}? on a success|\bon a success(?:ful (?:save|saving throw|one))?,? [^.]{0,40}?\bhalf as much (?:[a-z]+ (?:and [a-z]+ )?)?damage\b/i;

  /**
   * Half of the damage, not of something else ("moves half as much"): "or half as much", "takes half the
   * damage", "half as much fire damage".
   */
  static HALF_DAMAGE = /\b(?:or|and|takes?) half (?:as much|the|that)\b|\bhalf (?:as much |the |that much )?(?:[a-z]+ (?:and [a-z]+ )?)?damage\b/i;

  /**
   * Wording that ties damage before a save to the save after all ("unless it succeeds", "unless it makes a
   * DC 15 Con. saving throw", "neither happens unless it fails", "or half on a successful"); an "unless"
   * about something else ("or be Restrained unless it is Huge", "unless immune, and can roll") does not,
   * so its clause ends at a comma. A stop before a lowercase word is an abbreviation, not the sentence's end.
   */
  static SAVE_DECIDES_EARLIER_DAMAGE = /\bunless\b(?=(?:[^.;,]|\.(?=\s*[a-z]))*\b(?:succeed(?:s|ed)?|fail(?:s|ed)?|sav(?:e|es|ed|ing throw)|pass(?:es|ed)?)\b)|\bthat fails\b|\bfails? a\b|\bon a failed\b|\bhalf\b|\bsuccessful\b/i;

  /**
   * What a success on the item's own save does to its damage. dnd5e reads a blank outcome as half, but
   * an item's save halves only when its text says so ("or half as much damage on a successful one"):
   * "succeed or take 2d6 poison damage" deals nothing on a success. Damage taken before a save that only
   * decides a condition ("you take 4d6 Poison damage and must succeed on a saving throw or have the
   * Poisoned condition") is full either way. On an item describing several saves, the save's own damage
   * text can say half; with no half anywhere it is none, and half wording that follows another save
   * leaves dnd5e's default, as the sentence may be either's (Skylit Greaves). Null also when the primary
   * is not a save (a weapon's attack, a tool's check, an enricher's other type). A full outcome also
   * names its damage: only what comes before the save, as later damage (a poison's tick each turn)
   * would otherwise land in full on a success too. The item's own parts that match it are kept as they
   * are, as the text drops what DDB's modifiers carry ("2d6 plus your Dexterity modifier").
   */
  get #primarySaveOutcome(): { onSave: "half" | "none" | "full" | null; damageParts?: I5eDamagePart[] } | null {
    const save = this.actionData.save;
    if (!save || this.documentType === "container" || ["tool", "weapon", "staff"].includes(this.parsingType ?? "")) return null;
    const enricherType = this.enricher.type ?? this.enricher.activity?.type;
    if (enricherType && enricherType !== "save") return null;
    const html = DDBDescriptions.stripTables(this.#primaryDescription);
    const whole = DDBDescriptions.plainText(html);
    const own = new Set(DDBDescriptions.parseSaves(html).map((parsed) => DDBDescriptions.saveKey(parsed))).size > 1
      ? DDBDescriptions.saveDamageTexts(html).get(DDBDescriptions.saveKey(save)) ?? whole
      : whole;
    const halves = (text: string) => DDBDescriptions.halfOnSuccess(text) || DDBItem.ITEM_HALF_ON_SUCCESS.test(text);
    const rider = DDBDescriptions.saveRiderOutcome(html, save);
    // a half on the failure ("deals half damage with its own attacks") is not the save's, and a bare "or
    // half as much" halves damage only when the failure deals some
    const riderHalves = rider?.half === true && DDBItem.HALF_DAMAGE.test(rider.success)
      && ((/\bdamage\b/i).test(rider.success) || DDBDescriptions.parseDamageParts(rider.failure).parts.length > 0);
    if (halves(own) || riderHalves) return { onSave: "half" };
    const before = rider ? DDBItem.#damageBeforeConditionSave(rider) : null;
    if (before) {
      // each part the text reads is one of the item's own when one matches (unused, in order), else the text's
      const used: I5eDamagePart[] = [];
      const parts = before.map((read) => {
        const own = this.damageParts.find((part) => !used.includes(part) && DDBItem.#samePartAmount(part, read));
        if (!own) return read;
        used.push(own);
        return own;
      });
      if (used.length === before.length && used.length === this.damageParts.length) return { onSave: "full" };
      return { onSave: "full", damageParts: parts };
    }
    return { onSave: halves(whole) ? null : "none" };
  }

  /**
   * The damage a save's sentence deals before the save, untied to it, when the failure adds none of its
   * own: the save only decides a condition, so that damage lands whatever the roll. Null otherwise.
   */
  static #damageBeforeConditionSave(rider: { sentence: string; failure: string }): I5eDamagePart[] | null {
    const savePhrase = rider.sentence.search(/saving throw|\bsave\b/i);
    if (savePhrase <= 0 || DDBDescriptions.SAVE_DAMAGE_TIE.test(rider.sentence)
      || DDBItem.SAVE_DECIDES_EARLIER_DAMAGE.test(rider.sentence)) return null;
    const parts = DDBDescriptions.parseDamageParts(rider.sentence.slice(0, savePhrase)).parts;
    if (parts.length === 0 || DDBDescriptions.parseDamageParts(rider.failure).parts.length > 0) return null;
    return parts;
  }

  /** Whether two damage parts roll the same dice, or the same flat amount, of a shared type when both name one. */
  static #samePartAmount(part: I5eDamagePart, read: I5eDamagePart): boolean {
    const types = [...(part.types ?? [])];
    const readTypes = [...(read.types ?? [])];
    if (types.length > 0 && readTypes.length > 0 && !types.some((type) => readTypes.includes(type))) return false;
    if (part.denomination || read.denomination) {
      return Number(part.number) === Number(read.number) && Number(part.denomination) === Number(read.denomination);
    }
    return `${part.bonus ?? ""}`.trim() !== "" && `${part.bonus}`.trim() === `${read.bonus ?? ""}`.trim();
  }

  /** Who a save in the item's text is aimed at, read from a piece of it; a save always affects a creature. */
  #flatSaveTargetFor(text: string): I5eActivityTarget {
    const target = this.#targetFromDescription(text);
    if (target.affects && !target.affects.type) target.affects.type = "creature";
    return target;
  }

  /**
   * The primary save's own target when the text describes several different saves without
   * labelled sections, read like its siblings' (`flatSaveTarget`): an attunement save has no
   * area, and "throw the flask at a point within 30 feet" is a range, not the area. Null keeps
   * the item's target. Weapons are left alone: their primary is the attack.
   */
  get #flatPrimaryTarget(): I5eActivityTarget | null {
    if (!this.actionData.save || ["weapon", "staff"].includes(this.parsingType ?? "")) return null;
    const html = DDBDescriptions.stripTables(this.ddbDefinition.description ?? "");
    const saves = DDBDescriptions.parseSaves(html);
    if (new Set(saves.map((save) => DDBDescriptions.saveKey(save))).size < 2) return null;
    const scope = DDBDescriptions.saveScopes(html).get(DDBDescriptions.saveKey(this.actionData.save));
    return DDBActivityFactoryMixin.flatSaveTarget(scope, (text) => this.#flatSaveTargetFor(text));
  }

  /** The description text the primary activity describes: its own section, or the whole item. */
  get #primaryDescription(): string {
    return this.#primaryIsFirstSection
      ? this.multiSaveSections[0].slice.section
      : this.ddbDefinition.description ?? "";
  }

  /**
   * Build one save activity per mode of a multi-mode item.
   *
   * Called from build() rather than from the description scan so that it also reaches items whose
   * damage came from DDB - a weapon carrying two save riders never enters
   * #generateDamageFromDescription at all.
   */
  #generateMultiSaveActivities(): void {
    this._multiSaveActivityGeneration({
      text: this.ddbDefinition.description ?? "",
      primarySave: this.actionData.save,
      skipFirstSection: this.#primaryIsFirstSection,
      targetOverrideForSection: (section) => this.#sectionTarget(section),
      flatTargetFor: (text) => this.#flatSaveTargetFor(text),
    });
  }

  /**
   * Build one check activity per release check in the description.
   *
   * Sentence-scoped, so the whole description is read rather than the primary's section: a weapon
   * writes its escape check inside the grapple section. Called from build() rather than from the
   * damage scan, which never runs for an item whose damage came from DDB.
   */
  #generateCheckActivities(): void {
    this._checkActivityGeneration({ text: this.ddbDefinition.description ?? "" });
  }

  /**
   * The damage the item's own save names, for text that describes several different saves with
   * no labelled sections. Null when that does not apply, and for weapons, whose save riders sit
   * beside their attack. Without it the save takes every damage figure in the description, which
   * then belongs to the other saves: Many Hands' frighten save would deal the 10d6 of its
   * Constitution save.
   */
  get #ownSaveDamage(): I5eDamagePart[] | null {
    if (this.#primaryIsFirstSection || !this.actionData.save) return null;
    if (["weapon", "staff"].includes(this.parsingType ?? "")) return null;
    const html = this.ddbDefinition.description ?? "";
    const saves = DDBDescriptions.parseSaves(DDBDescriptions.stripTables(html));
    if (new Set(saves.map((save) => DDBDescriptions.saveKey(save))).size < 2) return null;
    const text = DDBDescriptions.saveDamageTexts(html).get(DDBDescriptions.saveKey(this.actionData.save));
    return text === undefined ? null : DDBDescriptions.saveOwnDamageParts(text);
  }

  #generateDamageFromDescription() {
    if (this.damageParts.length > 0) {
      logger.debug(`Skipping damage description parse as damage already created`);
      return;
    }
    const source = this.#primaryDescription;
    const sectioned = this.#primaryIsFirstSection;
    const description = utils.stripHtml(source).replace(/[\u2013-\u2013\u2212]/g, "-");

    const ownSaveDamage = this.#ownSaveDamage;
    const { parts, otherParts } = ownSaveDamage
      ? { parts: ownSaveDamage, otherParts: [] as I5eDamagePart[] }
      : DDBDescriptions.parseDamageParts(source);
    logger.debug(`${this.name} Description Damage matches`, { description, parts, otherParts, ownSaveDamage });
    this.damageParts.push(...parts);

    const regainExpression = new RegExp(/(regains|regain)\s+?(?:([0-9]+))?(?: *\(?([0-9 ]+d[0-9]+(?:\s*[-+]\s*[0-9]+)??)\)?)?\s+hit\s+points/i);
    const regainMatch = description.match(regainExpression);
    logger.debug(`${this.name} Description Healing matches`, { description, regainMatch });

    // DDB ships the healing amount as a hit-points bonus modifier on the same items whose text
    // says "regain 2d4 + 2 Hit Points" (Periapt of Health, the Potions of Healing); the modifier
    // part is already the primary heal, so the prose must not become a second "Healing" activity
    if (regainMatch && this.healingParts.length > 0) {
      logger.debug(`${this.name}: skipping description healing, granted modifiers already supply it`);
    } else if (regainMatch) {
      const damageValue = regainMatch[3] ? regainMatch[3] : regainMatch[2];
      const part = SystemHelpers.buildDamagePart({
        damageString: utils.parseDiceString(damageValue, "").diceString,
        type: "healing",
      });
      this.healingParts.push(part);
    }

    // On a sectioned item the leftover parts belong to the other modes' own activities, which
    // _multiSaveActivityGeneration builds; a catch-all "Damage" activity would double them up.
    // On a consumable the leftover damage follows on from the main use (burning at the start of
    // each turn, a poison's later damage), so it spends nothing: the stack would otherwise lose
    // another one on every tick. A charged item's leftover damage can be a mode of its own that
    // costs a charge, so it keeps the default.
    if (otherParts.length > 0 && !sectioned) {
      this.additionalActivities.push({
        name: `Damage`,
        type: "damage",
        options: {
          generateDamage: true,
          damageParts: otherParts,
          includeBaseDamage: false,
          consumptionTargetOverrides: this.documentType === "consumable" ? [] : null,
          activationOverride: {
            type: "special",
            value: null,
            condition: "",
          },
          durationOverride: {
            value: null,
            units: "inst",
            special: "",
          },
        },
      });
    }
  }

  /**
   * Read an activity target out of a piece of the item's rules text.
   */
  #targetFromDescription(text: string, { mutateRange = false } = {}): I5eActivityTarget {
    const affects = {
      count: "",
      type: "" as TTarget,
      choice: false,
      special: "",
    };
    const template = {
      count: "",
      contiguous: false,
      type: "" as TTemplate,
      size: "",
      width: "",
      height: "",
      units: "ft" as TTemplateUnits,
    };
    const target: I5eActivityTarget = {
      prompt: true,
      affects,
      template,
    };

    const targetsCreature = this.targetsCreature(text);
    const creatureTargetCount = (/(each|one|a|the) creature(?: or object)?/ig).exec(text);

    if (targetsCreature || creatureTargetCount) {
      affects.count = creatureTargetCount && ["one", "a", "the"].includes(creatureTargetCount[1]) ? "1" : "";
      affects.type = creatureTargetCount && creatureTargetCount[2] ? "creatureOrObject" : "creature";
    }
    const area = DDBDescriptions.textArea(text, { ignoreTargetRanges: true });
    if (area) {
      template.type = area.type;
      template.size = area.size;
      template.height = area.height;
      if (mutateRange && area.sizeWord === "of you" && this.actionData.range) {
        this.actionData.range.units = "self";
      }
    }

    return target;
  }

  /**
   * The target of one mode of a multi-mode item, or null when its section names no area of its
   * own - in which case the generated activity inherits the item's target.
   */
  #sectionTarget(section: string): I5eActivityTarget | null {
    const target = this.#targetFromDescription(section);
    return target.template?.size ? target : null;
  }

  #generateTargets(text: string = this.#primaryDescription) {
    this.actionData.target = this.#targetFromDescription(text, { mutateRange: true });
  }

  #removeMasteryContainer(text: string): string {
    if (!this.removeWeaponMasteryDescription) return text;
    if (this.documentType !== "weapon") return text;
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, "text/html");

    doc.querySelectorAll(".mastery-container").forEach((container) => {
      container.remove();
    });

    return doc.body.innerHTML;
  }

  async #generateDescription() {
    if (this.parsingType === "custom") {
      let description = this.ddbDefinition.description && this.ddbDefinition.description !== "null"
        ? this.ddbDefinition.description
        : "";
      description = this.ddbDefinition.notes
        ? description + `<p><blockquote>${this.ddbDefinition.notes}</blockquote></p>`
        : description;

      const chatAdd = utils.getSetting<boolean>("add-description-to-chat");
      this.data.system.description = {
        value: description,
        chat: chatAdd ? this.ddbDefinition.snippet ?? "" : "",
      };
    } else {
      this.ddbDefinition.description = await DDBTable.generateTable({
        parentName: this.name,
        html: this.ddbDefinition.description,
        updateExisting: this.updateExisting,
        sourceBook: this.data.system?.source?.book,
        notifier: this.notifier,
      });
      this.data.system.description = this.#getDescription();
    }
    this.data.system.description.value = this.#removeMasteryContainer(this.data.system.description.value);
  }


  #get2024Price() {
    if (this.is2014) return 0;
    if (!this.data.system.properties.includes("mgc")) {
      return 0;
    }

    let price = 0;
    if (this.parsingType === "scroll") {
      const level = DDBItem.scrollSpellLevel(this.ddbName);
      if (level !== null) {
        switch (level) {
          case 0:
            price = 30;
            break;
          case 1:
            price = 50;
            break;
          case 2:
            price = 200;
            break;
          case 3:
            price = 300;
            break;
          case 4:
            price = 2000;
            break;
          case 5:
            price = 3000;
            break;
          case 6:
            price = 20000;
            break;
          case 7:
            price = 25000;
            break;
          case 8:
            price = 30000;
            break;
          case 9:
            price = 100000;
            break;
          default:
            price = 0; // no match
        }
      }
    } else {
      switch (ItemRarity.first(this.data.system)) {
        case "common":
          price = 100;
          break;
        case "uncommon":
          price = 400;
          break;
        case "rare":
          price = 4000;
          break;
        case "veryRare":
          price = 40000;
          break;
        case "legendary":
          price = 200000;
          break;
        case "artifact":
        default:
          price = 0;
      }

      if (this.parsingType === "consumable") {
        price /= 2;
      }
    }

    return price;
  }

  #generatePrice() {
    let value = this.ddbDefinition.cost
      ? Number.parseFloat(String(this.ddbDefinition.cost))
      : 0;

    if (value === 0) value = this.#get2024Price();

    this.data.system.price = {
      "value": Number.isInteger(value) ? value : (value * 10),
      "denomination": Number.isInteger(value) ? "gp" : "sp",
    };
  }

  #generateCapacity() {
    if (!("capacity" in this.data.system)) return;
    if (this.ddbDefinition.capacityWeight) {
      this.data.system.capacity.weight = {
        units: "lb",
        value: this.ddbDefinition.capacityWeight,
      };
    }
  }

  #generateCurrency() {
    if (!("currency" in this.data.system)) return;
    if (!this.ddbItem.currency) return;
    this.data.system.currency = {
      cp: this.ddbItem.currency?.cp ?? 0,
      sp: this.ddbItem.currency?.sp ?? 0,
      ep: this.ddbItem.currency?.ep ?? 0,
      gp: this.ddbItem.currency?.gp ?? 0,
      pp: this.ddbItem.currency?.pp ?? 0,
    };
  }

  #generateWeightless() {
    const isWeightless = this.ddbDefinition.weightMultiplier === 0;
    if (isWeightless) {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, "weightlessContents");
    }
  }

  // `injected` dictionary properties (e.g. TGC firearm props) only exist in
  // the dnd5e system config once DDBRuleJournalFactory.registerRules has run.
  // Emitting them before injection makes dnd5e's validProperties filtering drop
  // them or render them unlabeled, so gate on the config being present.
  #weaponPropertyAllowed(property: { value: string; injected?: boolean }) {
    return !property.injected || CONFIG.DND5E.itemProperties?.[property.value] !== undefined;
  }

  #generateStaffProperties() {
    const weaponBehavior = this.ddbDefinition.weaponBehaviors[0];
    if (!weaponBehavior?.properties || !Array.isArray(weaponBehavior.properties)) return;

    DICTIONARY.weapon.properties.filter((p) =>
      weaponBehavior.properties.find((prop) => prop.name === p.name) !== undefined
      && this.#weaponPropertyAllowed(p),
    ).map((p) => p.value).forEach((prop) => {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, prop);
    });

    // a 2024 staff's quarterstaff mastery (Topple) is one of the same weapon behaviour properties
    const masteryKeys = Object.keys(CONFIG.DND5E.weaponMasteries ?? {});
    const behaviourNames = weaponBehavior.properties.map((p) => p.name.toLowerCase().replaceAll(" ", "").replaceAll("-", ""));
    const mastery = masteryKeys.find((key) => behaviourNames.includes(key.toLowerCase()));
    if (mastery) foundry.utils.setProperty(this.data, "system.mastery", mastery);
  }

  #generateWeaponProperties() {
    // merge rather than assign, like every other property generator here:
    // `overrides.earlyProperties` (e.g. `foc` on a "Staff of ..." Arcane Focus,
    // which parses as a weapon) is applied during #prepare, and an assignment
    // drops it.
    DICTIONARY.weapon.properties
      .filter((property) => {
        if (!this.#weaponPropertyAllowed(property)) return false;
        // if it is a weapon property
        if (this.ddbDefinition.properties
          && Array.isArray(this.ddbDefinition.properties)
          && this.ddbDefinition.properties.some((prop) => prop.name === property.name)
        ) {
          return true;
        }
        // if it is a granted property
        if (this.ddbDefinition.grantedModifiers
          && Array.isArray(this.ddbDefinition.grantedModifiers)
          && this.ddbDefinition.grantedModifiers.some((prop) =>
            prop.type === "weapon-property"
            && prop.friendlySubtypeName === property.name,
          )
        ) {
          return true;
        }
        // else not a property
        return false;
      })
      .map((property) => property.value)
      .forEach((prop) => {
        this.data.system.properties = utils.addToProperties(this.data.system.properties, prop);
      });
    // DDB's silvered weapons are catalogue weapons of their own ("Longsword, Silver") without the
    // Silvered property; they import as the core weapon with it
    if (weaponMaterialVariant(this.ddbDefinition.type)?.silvered) {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, "sil");
    }
  }

  #getWeaponProficient(): boolean | null {
    if (!("type" in this.data.system)) return null;
    // if it's a simple weapon and the character is proficient in simple weapons:
    if (
      this.characterProficiencies.some((proficiency) => proficiency.name === "Simple Weapons")
      && this.data.system.type.value.includes("simple")
    ) {
      return true;
    } else if (
      this.characterProficiencies.some((proficiency) => proficiency.name === "Martial Weapons")
      && this.data.system.type.value.includes("martial")
    ) {
      return true;
    } else {
      const types = [this.ddbDefinition.type, weaponMaterialVariant(this.ddbDefinition.type)?.base]
        .filter((type): type is string => Boolean(type))
        .map((type) => type.toLowerCase());
      const proficient = this.characterProficiencies.some((proficiency) =>
        types.includes(proficiency.name.toLowerCase()),
      );
      if (proficient) return proficient;
    }
    return null;
  };

  #getAbility(): T5eAbility | null {
    const properties = this.data.system.properties as string[];
    // finesse weapons can choose freely, and is now automated
    if (properties.includes("fin")) {
      return null;
    }

    // thrown, but not finesse weapon: STR
    if (properties.includes("thr")) {
      return "str";
    }

    // if it's a ranged weapon, and mot a reach weapon (long = 10 (?))
    const longRange = foundry.utils.getProperty(this.data, "system.range.long") as number | undefined;
    if (longRange !== undefined && Number.isInteger(longRange) && longRange > 5 && !properties.includes("rch")) {
      return "dex";
    }

    // the default is null (auto based on base)
    return null;
  }

  #getWeaponAbility(): T5eAbility | null {
    let result: T5eAbility | null = null;
    const ability = this.#getAbility();
    const mockAbility = ability === null
      ? (this.data.system.properties as string[]).includes("fin") ? "dex" : "str"
      : ability;

    const abilityValue = (ab: T5eAbility): number | undefined => this.characterEffectAbilities[ab]?.value;
    const mockAbilityValue = abilityValue(mockAbility);

    // warlocks can use cha for their Hex weapon
    if (this.flags.classFeatures.includes("hexWarrior") || (!this.is2014 && this.flags.classFeatures.includes("pactWeapon"))) {
      const chaValue = abilityValue("cha");
      if (chaValue !== undefined && mockAbilityValue !== undefined && chaValue >= mockAbilityValue) {
        result = "cha";
      }
    }
    // kensai monks
    if (this.flags.classFeatures.includes("kenseiWeapon") || this.flags.classFeatures.includes("monkWeapon")) {
      const dexValue = abilityValue("dex");
      if (dexValue !== undefined && mockAbilityValue !== undefined && dexValue >= mockAbilityValue) {
        result = "dex";
      }
    }
    if (this.flags.magicItemAttackInt && (this.ddbDefinition.magic || this.data.system.properties.includes("mgc") || this.infusionDetail)) {
      const intValue = abilityValue("int");
      if (intValue !== undefined && mockAbilityValue !== undefined && intValue > mockAbilityValue) {
        result = "int";
      }
    }
    const setAbility = result !== null
      ? result
      : mockAbility;
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.ability", setAbility);

    return result;
  }

  #isHalfToolProficiencyRoundedUp(ab: T5eAbility): boolean {
    const longAbility = DICTIONARY.actor.abilities
      .filter((ability) => ab === ability.value)
      .map((ability) => ability.long)[0];
    const roundUp = DDBModifiers.filterBaseModifiers(this.ddbData, "half-proficiency-round-up", { subType: `${longAbility}-ability-checks` });
    return Array.isArray(roundUp) && roundUp.length > 0;
  }

  #getToolProficiency(toolName: string, ability: T5eAbility) {
    const mods = DDBModifiers.getAllModifiers(this.ddbData, { includeExcludedEffects: true });
    const modifiers = mods
      .filter((modifier) => modifier.friendlySubtypeName === toolName)
      .map((mod) => mod.type);

    const toolExpertise = this.ddbData.character?.classes
      ? this.ddbData.character.classes.some((cls) =>
        cls.classFeatures.some((feature) => feature.definition.name === "Tool Expertise" && cls.level >= feature.definition.requiredLevel),
      )
        ? 2
        : 1
      : 1;

    const halfProficiency
      = DDBModifiers.getChosenClassModifiers(this.ddbData).find(
        (modifier) =>
          // Jack of All trades/half-rounded down
          (modifier.type === "half-proficiency" && modifier.subType === "ability-checks")
          // e.g. champion for specific ability checks
          || this.#isHalfToolProficiencyRoundedUp(ability),
      ) !== undefined
        ? 0.5
        : 0;

    const proficient = modifiers.includes("expertise")
      ? 2
      : modifiers.includes("proficiency")
        ? toolExpertise
        : halfProficiency;

    return proficient;
  }

  #generateAmmunitionSpecifics() {
    if (!("damage" in this.data.system)) return;
    this.activityOptions.generateRange = true;
    // DDB types the family record of a magic weapon of any kind ("Shadow Blade", above its
    // Longsword / Rapier variants) as Ammunition; the charges its text gives are the weapon's
    if (this.ddbDefinition.magic && (this.ddbItem.limitedUse || DDBItem.textChargeCount(this.ddbDefinition.description ?? "") !== null)) {
      this._generateUses();
    }

    if (this.damageParts.length > 0) {
      this.data.system.damage = {
        replace: false,
        base: this.damageParts[0],
      };
    }

    // dnd5e filters a weapon's ammunition dropdown on subtype equality, so an
    // ammunition item we can't classify would be hidden from any weapon that
    // does have a type. Fall back to the name inference rather than leave it blank.
    const ammoType = DDBItem.getPublisherAmmunitionTypeByName(
      this.rawDDBName,
      DDBSources.getDocumentSourceCategoryId(this.data),
    )
      ?? DICTIONARY.actor.proficiencies
        .find((prof) =>
          prof.type === "Ammunition"
          && (
            prof.name.toLowerCase() === this.rawDDBName.toLowerCase().split(",")[0].trim()
            || prof.name.toLowerCase() === this.rawDDBName.toLowerCase().split(" ")[0].trim()
          ),
        )?.ammunitionType
      ?? DDBItem.inferAmmunitionType(this.rawDDBName);

    if (ammoType) {
      foundry.utils.setProperty(this.data, "system.type.subtype", ammoType);
      this.systemType.subtype = ammoType;
    }
  }

  #generateArmorSpecifics() {
    if (!("armor" in this.data.system)) return;
    const armorData = this.data.system.armor;
    if (!armorData) return;
    armorData.value = this.ddbDefinition.armorClass;
    foundry.utils.setProperty(this.data, "system.strength", this.ddbDefinition.strengthRequirement ?? 0);
    if (this.ddbDefinition.stealthCheck === 2) {
      foundry.utils.setProperty(this.data, "system.properties", utils.addToProperties(this.data.system.properties as string[], "stealthDisadvantage"));
    }
    this.#generateArmorMaxDex();
    this.#generateProficient();
    this._generateUses();
    if (!this.data.name.toLowerCase().includes("armor")) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.alternativeNames", [`${this.name} Armor`]);
    }
  }

  #generateConsumableSpecifics() {
    if (!("type" in this.data.system)) return;
    if (this.data.system.type.value === "wand") this.addMagical = true;
    this._generateConsumableUses();
    if (["Potion", "Poison"].includes(this.overrides.ddbType ?? this.ddbDefinition.subType ?? "")) {
      this.actionData.target = {
        "template": {
          "contiguous": false,
          "units": "ft",
          "type": "",
        },
        "affects": {
          "choice": false,
          "count": "1",
          "type": "creature",
          "special": "",
        },
      };
      this.actionData.range = {
        "units": "touch",
        "override": false,
        "special": "",
      };
    } else {
      this.#generateTargets();
    }
    this.#generateDamageFromDescription();
  }

  #generateLootSpecifics() {
    if (this.systemType.value) {
      // Loot-parsed items that resolved to a consumable document (e.g. plain
      // adventuring gear) get consumable uses. True loot documents (gems, art
      // objects etc) don't: the 5e loot schema has no uses/activities, so the
      // default 1-use self-consumption is meaningless for them.
      if (this.documentType !== "loot") this._generateConsumableUses();
      this.#generateTargets();
      this.#generateDamageFromDescription();
    }
    if (this.documentType === "container") {
      this.#generateCapacity();
      this.#generateCurrency();
      this.#generateWeightless();
    }
  }

  #generateScrollSpecifics() {
    // KNOWN_ISSUE_4_0: what kind of activity type are scrolls?
    this.addMagical = true;
    this._generateConsumableUses();
    // dnd5e prices scroll crafting from this flag (Consumable#getCraftCost) and reads the cast
    // level for roll data from it, as createScrollFromSpell sets it.
    const level = DDBItem.scrollSpellLevel(this.ddbName);
    if (level !== null) {
      foundry.utils.setProperty(this.data, "flags.dnd5e.spellLevel", { base: level, value: level });
    }
  }

  #generateStaffSpecifics() {
    this.activityOptions.generateAttack = true;
    this.#generateStaffProperties();
    if ("proficient" in this.data.system) {
      this.data.system.proficient = this.#getWeaponProficient();
    }
    if ("range" in this.data.system) {
      this.data.system.range = this.#getWeaponBehaviourRange();
    }
    this.actionData.ability = this.#getAbility();
    if ("range" in this.data.system) {
      this.actionData.meleeAttack = this.data.system.range.long === 5;
    }
    if (!game.modules.get("magicitems")?.active && !game.modules.get("items-with-spells-5e")?.active) {
      this._generateUses();
    }
    if (this.damageParts.length > 0 && "damage" in this.data.system) {
      this.data.system.damage = {
        base: this.damageParts[0],
        versatile: this.versatileDamage ?? undefined,
        // parts: this.actionData.save
        //   ? []
        //   : this.damageParts.slice(1),
      };
    }
  }

  /**
   * The ability for a tool item's check. 2024 tool descriptions state it ("Ability: Dexterity"),
   * which wins; otherwise the dictionary default for the item's ruleset.
   */
  #getToolAbility(): T5eAbility {
    const stated = (/Ability:\s*(?:<\/strong>)?\s*([a-z]+)/i).exec(this.ddbDefinition.description ?? "")?.[1];
    const statedAbility = stated
      ? DICTIONARY.actor.abilities.find((a) => a.long === stated.toLowerCase())?.value
      : undefined;
    if (statedAbility) return statedAbility as T5eAbility;
    const tool = DICTIONARY.actor.proficiencies.find((prof) => prof.name === this.rawDDBName);
    return tool ? utils.getToolAbility(tool, { is2014: this.is2014 }) : "dex";
  }

  #generateToolSpecifics() {
    this.activityOptions.generateCheck = true;
    this.actionData.ability = this.#getToolAbility();
    if ("proficient" in this.data.system) {
      this.data.system.proficient = this.ddbData
        ? this.#getToolProficiency(this.rawDDBName, this.actionData.ability)
        : 0;
    }
    this._generateUses();
  }

  /**
   * DDB's Firearm property (id 33): "You don't add your ability modifier to the
   * weapon's damage, unless otherwise stated." dnd5e always appends @mod to a
   * weapon's *base* damage part (attack-data.mjs#_processDamagePart) and offers
   * no opt-out, so these weapons carry their damage on the activity instead,
   * where non-base parts are left alone.
   * @returns {boolean} true if this is a weapon with the DDB Firearm property
   */
  get isFirearm(): boolean {
    if (this.parsingType !== "weapon") return false;
    return (this.ddbDefinition.properties ?? []).some((property) => property.name === "Firearm");
  }

  /**
   * Critical Shot (Gunslinger 2) expands the critical range of Ranged weapons.
   * Unlike Overkill's 1d8 this does include firearms, which are Ranged weapons
   * like any other; thrown melee weapons (attackType 1) are still excluded.
   * @returns {number | null} the critical hit threshold, or null to leave it alone
   */
  get rangedCriticalThreshold(): number | null {
    if (this.parsingType !== "weapon") return null;
    if (this.ddbDefinition.attackType !== 2) return null;
    // ac5e ships its own transferred effect for this feature
    // (enrichers/class/gunslinger/CriticalShot.ts), so stand down and let it win
    if (SystemHelpers.effectModules().ac5eInstalled) return null;
    return DDBItem.getCriticalShotThreshold(this.ddbData.character?.classes);
  }

  /**
   * Overkill's other half: "If you already add your modifier to the damage roll,
   * the target takes an extra 1d8 damage of the weapon's type." That is every
   * Ranged weapon which is not a firearm. DDB's attackType 2 marks the ranged
   * weapon table, so thrown melee weapons (Dagger, Handaxe, Javelin) are
   * excluded while the Dart, a Simple Ranged Weapon, is not.
   * @returns {boolean} true if the importer must supply Overkill's extra 1d8 on this weapon
   */
  get hasOverkillRangedDamage(): boolean {
    if (this.parsingType !== "weapon") return false;
    if (!this.flags.classFeatures.includes("overkill")) return false;
    if (this.isFirearm) return false;
    if (this.ddbDefinition.attackType !== 2) return false;
    // MHP adds the die to ranged weapons' base damage at roll time. Firearms use
    // non-base parts, so their separate ability modifier remains importer-owned.
    const registeredSettings: ReadonlyMap<string, unknown> = game.settings.settings;
    if (game.modules.get("mage-hand-press-core")?.active
      && registeredSettings.has("mage-hand-press-core.gunslinger")
      && utils.getSetting<{ mankillerOverkill?: boolean }>("gunslinger", "mage-hand-press-core")?.mankillerOverkill) {
      return false;
    }
    return true;
  }

  #generateWeaponSpecifics() {
    this.activityOptions.generateAttack = true;
    const criticalThreshold = this.rangedCriticalThreshold;
    if (criticalThreshold) this.activityOptions.criticalThreshold = criticalThreshold;
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.damage", this.flags.damage);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.classFeatures", this.flags.classFeatures);
    this.#generateWeaponProperties();
    const proficientFeatures = ["pactWeapon", "kenseiWeapon"];
    if ("proficient" in this.data.system) {
      this.data.system.proficient = this.flags.classFeatures.some((feat) => proficientFeatures.includes(feat))
        ? true
        : this.#getWeaponProficient();
    }

    if (this.flags.classFeatures.includes("OffHand") && this.actionData.activation) this.actionData.activation.type = "bonus";
    // a copySRD stub has already supplied a real range; DDB leaves both range
    // fields null on the definitions those stubs exist to repair, so assigning
    // here would wipe it
    const keepSRDRange = Boolean(this.enricher.documentStub?.copySRD)
      && !this.ddbDefinition.range
      && !this.ddbDefinition.longRange;
    if ("range" in this.data.system && !keepSRDRange) {
      this.data.system.range = this.#getWeaponRange();
    }
    this._generateUses();
    this.actionData.ability = this.#getWeaponAbility();
    if (this.ddbDefinition.attackType === 1) {
      this.actionData.meleeAttack = true;
    } else {
      this.actionData.meleeAttack = false;
    }
    // DDB gives the Nets a fixed 0. Alone it is no damage at all, as the dnd5e SRD Net has; beside
    // extra damage (Ruidium Net's 2d6 psychic) it stays the base, so the extra part is not promoted
    // to a base that dnd5e would add the ability modifier to.
    const onlyPart = this.damageParts.length === 1 ? this.damageParts[0] : null;
    if (this.ddbDefinition.fixedDamage === 0 && !this.versatileDamage
      && onlyPart && String(onlyPart.bonus) === "0" && !onlyPart.denomination
    ) {
      this.damageParts = [];
    }
    if (this.damageParts.length > 0 && "damage" in this.data.system) {
      if (this.isFirearm) {
        // leaving system.damage.base empty is the point: with no base part dnd5e has nothing to append @mod to.
        // A "Restriction:" rider attack (see #generateWeaponDamageParts) rolls only
        // its rider dice on such a weapon, which is what the Slayer copies' extras want.
        if (this.flags.classFeatures.includes("overkill")) {
          // Overkill (Gunslinger 11) puts the modifier back. It rides along as
          // its own part rather than restoring the base damage, so a firearm
          // looks the same either way and only this part comes and goes.
          this.damageParts.splice(1, 0, SystemHelpers.buildDamagePart({
            damageString: "@mod",
            types: this.damageParts[0].types ?? null,
          }));
        }
        this.activityOptions.includeBaseDamage = false;
        this.activityOptions.damageParts = this.damageParts;
      } else {
        if (this.hasOverkillRangedDamage) {
          this.damageParts.push(SystemHelpers.buildDamagePart({
            damageString: "1d8",
            types: this.damageParts[0].types ?? null,
          }));
        }
        this.data.system.damage = {
          base: this.damageParts[0],
          versatile: this.versatileDamage ?? undefined,
          // parts: this.actionData.save
          //   ? []
          //   : this.damageParts.slice(1),
        };
      }
    }

    const dictionaryWeapon = DICTIONARY.actor.proficiencies
      .find((prof) =>
        prof.type === "Weapon" && prof.name.toLowerCase() === this.ddbDefinition.type?.toLowerCase(),
      );

    const publisherAmmunitionType = DDBItem.getPublisherAmmunitionTypeByWeapon(
      this.ddbDefinition.type,
      DDBSources.getDocumentSourceCategoryId(this.data),
    );

    if (publisherAmmunitionType) {
      foundry.utils.setProperty(this.data, "system.ammunition.type", publisherAmmunitionType);
      this.data.system.properties = utils.addToProperties(this.data.system.properties, "amm");
    } else if (dictionaryWeapon?.ammunitionType) {
      foundry.utils.setProperty(this.data, "system.ammunition.type", dictionaryWeapon.ammunitionType);
    } else if (this.ddbDefinition.attackType === 2) {
      // ranged only: stops a melee weapon whose name happens to match a pattern
      // (a "Bowstaff") from being handed an ammunition type and property.
      const inferredAmmunitionType = DDBItem.inferAmmunitionType(this.ddbDefinition.type, this.rawDDBName);
      if (inferredAmmunitionType) {
        foundry.utils.setProperty(this.data, "system.ammunition.type", inferredAmmunitionType);
        // some third party firearms carry Firearm/Reload/Magazine but no DDB
        // ammunition property at all, and dnd5e shows no ammunition selector
        // without `amm` whatever the type is.
        this.data.system.properties = utils.addToProperties(this.data.system.properties, "amm");
      }
    }
    if (dictionaryWeapon?.mastery) {
      foundry.utils.setProperty(this.data, "system.mastery", dictionaryWeapon.mastery);
    } else if (this.ddbDefinition.properties) {
      const masteryKeys = Object.keys(CONFIG.DND5E.weaponMasteries ?? {});
      const possibleMasteryPropertyKeys = this.ddbDefinition.properties.map((p) =>
        p.name.toLowerCase().replaceAll(" ", "").replaceAll("-", ""),
      );
      const masteryPropertyKey = masteryKeys.find((key) =>
        possibleMasteryPropertyKeys.includes(key.toLowerCase()),
      );
      if (masteryPropertyKey) {
        foundry.utils.setProperty(this.data, "system.mastery", masteryPropertyKey);
      }
    }
    if (dictionaryWeapon?.properties?.fir
      && this.characterProficiencies.some((proficiency) => proficiency.name === "Firearms")
      && "proficient" in this.data.system
    ) {
      this.data.system.proficient = 1;
    }
    // DDB ships the Boomerang type with no properties; the dictionary's Returning only marks its
    // return on a miss, as dnd5e spends quantity only on thrown and ammunition attacks
    if (dictionaryWeapon?.properties?.ret) {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, "ret");
    }
    if ("proficient" in this.data.system && DDBItem.coveredByOtherProficiency(dictionaryWeapon, this.characterProficiencies)) {
      this.data.system.proficient = 1;
    }

  }

  #generateWondrousSpecifics() {
    if (this.isContainer) {
      this.#generateCurrency();
      this.#generateWeightless();
    }
    if (!this.isContainer && !this.tattooType && !this.isSpellwrought
      && "armor" in this.data.system && "type" in this.data.system
      && "strength" in this.data.system && "properties" in this.data.system
    ) {
      this.data.system.armor = {
        value: null,
        dex: null,
      };
      this.data.system.type.value = this.overrides.armorType
        ?? (this.isClothingTag ? "clothing" : "trinket");
      this.data.system.strength = 0;
      this.data.system.properties = utils.removeFromProperties(this.data.system.properties, "stealthDisadvantage") as TEquipmentProperties[];
      this.data.system.proficient = null;
    }
    this._generateUses();
    if (!this.isTattoo && !this.isSpellwrought) {
      this.#generateCapacity();
    }
    if (this.isSpellwrought && !this.tattooType && "uses" in this.data.system) {
      this.data.system.uses = {
        spent: 0,
        max: "1",
        recovery: [],
        autoDestroy: true,
      };
    }
    this.#generateTargets();
    this.#generateDamageFromDescription();
  }

  #generateAttunement() {
    if (!("attunement" in this.data.system)) return;
    const attunement = this.#attunementType();
    if (attunement) this.data.system.attunement = attunement;
  }

  /** The item's attunement, or null when DDB says it takes none. */
  #attunementType(): "optional" | "required" | null {
    return DDBItem.attunementFor({
      description: this.ddbDefinition.description,
      isAttuned: this.ddbItem.isAttuned,
      canAttune: this.ddbDefinition.canAttune,
      ddbName: this.ddbName,
    });
  }

  /**
   * An item's attunement from DDB's flags and text, or null when it takes none. The printed optional
   * heading wins over DDB's flag, which says some of these items can't be attuned (Longspike, Ring of
   * Fungal Symbiosis), and a Spell Gem only takes optional attunement, whatever a character calls one.
   */
  static attunementFor({ description, isAttuned, canAttune, ddbName }: {
    description?: string | null;
    isAttuned?: boolean;
    canAttune?: boolean;
    ddbName: string;
  }): "optional" | "required" | null {
    if (DDBItem.optionalAttunementSections(description ?? "")) return "optional";
    if (!isAttuned && !canAttune) return null;
    return ddbName.startsWith("Spell Gem") ? "optional" : "required";
  }

  /**
   * Whether the item's magic works only once attuned: its activities other than a weapon's attacks
   * get `visibility.requireMagic` as they are built (DDBItemActivity, and the enricher factory's
   * default), which dnd5e turns into requireAttunement.
   */
  get requiresAttunement(): boolean {
    return this.#attunementType() === "required";
  }

  /**
   * On an item with an "Optional Attunement." heading, the properties that heading grants work
   * only while attuned: an activity built from an "OA: Name." paragraph (losing the prefix), and a
   * cast of a spell the text names only in those paragraphs, get `requireAttunement`, which dnd5e
   * keeps on an optionally attuned item and uses to hide the activity until it is attuned.
   * Passive bonuses can't be gated this way, as dnd5e applies an optional item's effects whether
   * or not it is attuned.
   */
  #hideOptionalAttunementActivities() {
    const sections = DDBItem.optionalAttunementSections(this.ddbDefinition.description ?? "");
    if (!sections) return;
    const activities = Object.values((foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivity>);
    for (const activity of activities) {
      const name = activity.name ?? "";
      const prefix = (/^OA:\s*/i).exec(name);
      let attuned = Boolean(prefix);
      if (prefix) {
        activity.name = name.slice(prefix[0].length);
      } else if (activity.type === "cast") {
        const spell = name.replace(/\s*\(.*\)\s*$/, "").replace(/[‘’]/g, "'");
        const names = ItemDescriptionSpells.spellings(spell).map((spelling) => utils.escapeRegExp(spelling)).join("|");
        if (names !== "") {
          const pattern = new RegExp(`(?<![\\w'])(?:${names})(?![\\w'])`, "i");
          attuned = sections.attuned.some((paragraph) => pattern.test(paragraph))
            && !sections.other.some((paragraph) => pattern.test(paragraph));
        }
      }
      if (attuned) foundry.utils.setProperty(activity, "visibility.requireAttunement", true);
    }
  }

  #generateWandAndRodSpecifics() {
    this.addMagical = true;
    this._generateUses();
    this.#generateTargets();
    this.#generateDamageFromDescription();
    this.data.system.properties = utils.addToProperties(this.data.system.properties, "foc");
  }

  #generateTypeSpecifics() {
    switch (this.parsingType) {
      case "ammunition": {
        this.#generateAmmunitionSpecifics();
        break;
      }
      case "armor": {
        this.#generateArmorSpecifics();
        break;
      }
      case "consumable": {
        this.#generateConsumableSpecifics();
        break;
      }
      case "loot": {
        this.#generateLootSpecifics();
        break;
      }
      case "scroll": {
        this.#generateScrollSpecifics();
        break;
      }
      case "staff": {
        this.#generateStaffSpecifics();
        break;
      }
      case "tool": {
        this.#generateToolSpecifics();
        break;
      }
      case "weapon": {
        this.#generateWeaponSpecifics();
        break;
      }
      case "wondrous": {
        this.#generateWondrousSpecifics();
        break;
      }
      case "wand":
      case "rod": {
        this.#generateWandAndRodSpecifics();
        break;
      }
      case "custom":
      default: {
        foundry.utils.setProperty(this.data, "flags.ddbimporter.id", this.ddbItem.id);
        foundry.utils.setProperty(this.data, "flags.ddbimporter.custom", true);
        // this.data.system.source = "Custom item";
        // no matching case, try custom item parse
      }
    }
    this.#generateFoodProperties();
  }

  /**
   * The dnd5e 6.1 food property for a food consumable: DDB carries neither, so a Waterskin is
   * hydrating and every other food item (rations, meals) nutritious. Null when the system does not
   * register that property for food (dnd5e before 6.1).
   */
  static foodProperty(name: string): "hydrating" | "nutritious" | null {
    const property = name === "Waterskin" ? "hydrating" : "nutritious";
    const foodProperties = (CONFIG.DND5E.validProperties.consumable as Set<string> & { food?: Set<string> }).food;
    return foodProperties?.has(property) ? property : null;
  }

  #generateFoodProperties() {
    if (this.documentType !== "consumable" || this.systemType.value !== "food") return;
    const property = DDBItem.foodProperty(this.rawDDBName);
    if (property) this.data.system.properties = utils.addToProperties(this.data.system.properties, property);
  }

  /**
   * A once-per-reset limit on each spell or property: "can't be used to cast it again until the next
   * dawn", "can't cast that spell again from it until the next dawn" (Book of Vile Darkness). The
   * capture is the reset when the text names dawn or dusk.
   */
  static PER_SPELL_LIMIT = /(?:can't be used (?:this way )?again|can't be used to cast (?:it|this spell|that spell|the spell) again|can't cast (?:it|this spell|that spell|the spell) again (?:from (?:it|them)|in this way|this way)? ?) ?until the next(?: (dawn|dusk))?/i;

  parsePerSpellMagicItem(useDescription = ""): IPerSpell {
    const result: IPerSpell = {
      isPerSpell: false,
      charges: null,
    };
    const limitedUseRegex = DDBItem.PER_SPELL_LIMIT;
    if (useDescription === "") {
      // some times 1 use per day items, like circlet of blasting have nothing in
      // the limited use description, fall back to this
      // can’t be used to cast that spell again until the next
      // can't be used this way again until the next dawn.
      // a vestige's later stages add their own limits, read only from the stage they belong to
      if (limitedUseRegex.test(DDBItem.normalizeUseText(Vestige.descriptionAtStage(this.ddbDefinition.description ?? "", this.ddbName)))) {
        result.isPerSpell = true;
        result.charges = 1;
        return result;
      }
      return result;
    }

    const perSpell = /each ([A-z]*|\n*) per/i;
    const match = perSpell.exec(useDescription);
    if (match) {
      result.isPerSpell = true;
      result.charges = DICTIONARY.magicitems.nums.find((num) => num.id == match[1])?.value ?? null;
    }

    if (!match) {
      if (limitedUseRegex.test(DDBItem.normalizeUseText(useDescription))) {
        result.isPerSpell = true;
        result.charges = 1;
      }
    }

    return result;
  }

  /** The dawn or dusk a per-spell limit names ("can't cast that spell again from it until the next dawn"). */
  static perSpellResetPeriod(description: string): TLimitedUsePeriod | null {
    const period = DDBItem.PER_SPELL_LIMIT.exec(DDBItem.normalizeUseText(description))?.[1];
    return period ? period.toLowerCase() as TLimitedUsePeriod : null;
  }

  #getSpellReset(): { period: TLimitedUsePeriod | undefined; isCharges: boolean } {
    const itemLimitedUse = this.ddbItem.limitedUse;
    if (itemLimitedUse) {
      const reset = itemLimitedUse.resetType
        ? DICTIONARY.resets.find((candidate) => candidate.id == itemLimitedUse.resetType)
        : undefined;
      return {
        period: reset?.value,
        isCharges: reset?.isCharges ?? false,
      };
    }

    return {
      period: DDBItem.getMagicItemResetType(this.ddbDefinition.description) ?? undefined,
      isCharges: true,
    };
  }


  /**
   * The names an item spell's cast activity is built from. `idName` stubs the activity id and keeps
   * the " (Legacy)" marker a character import gives a 2014 spell, unless the cast was relinked to the
   * 2024 printing, so turning the suffix setting on or off relabels the cast without changing the id
   * a re-import, a macro or an effect link finds. `activityName` is the label, which drops the marker
   * when the cast was relinked or the suffix setting is off.
   */
  static castActivityNames(spellName: string, { relinked2024, legacySuffix }: { relinked2024: boolean; legacySuffix: boolean }): { idName: string; activityName: string } {
    const bare = spellName.replace(/\s*\(Legacy\)\s*$/i, "");
    const idName = relinked2024 ? bare : spellName;
    return { idName, activityName: legacySuffix ? idName : bare };
  }

  /**
   * The generated cast activity id, or one stubbed from the spell name alone when the item already
   * has an activity with that id (the name-based stub collides on long item names).
   */
  static uniqueCastActivityId(id: string, spellName: string, existingIds: Set<string>): string {
    if (!existingIds.has(id)) return id;
    let n = 1;
    let unique = utils.namedIDStub(spellName, { prefix: "cast", postfix: n });
    while (existingIds.has(unique)) unique = utils.namedIDStub(spellName, { prefix: "cast", postfix: ++n });
    return unique;
  }

  /**
   * The spells compendium entry an item's cast links to. DDB ships many 2024 items with the 2014
   * printing of their spell (Potion of Heroism casts the 2014 Bless), so a 2024 item links the
   * 2024 spell of the same name when the compendium has one, and keeps the 2014 printing only
   * when no 2024 version exists there.
   */
  static itemSpellCompendiumEntry<T extends object>(index: Iterable<T>, spell: I5eSpellItem, item2024: boolean): T | undefined {
    const entries = [...index];
    // a spell read from the item's description is already the compendium entry it names
    const descriptionUuid = foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpellUuid") as string | undefined;
    const definitionId = foundry.utils.getProperty(spell, "flags.ddbimporter.definitionId");
    const byDefinition = descriptionUuid
      ? entries.find((entry) => (entry as { uuid?: string }).uuid === descriptionUuid)
      : entries.find((entry) => foundry.utils.getProperty(entry, "flags.ddbimporter.definitionId") === definitionId);
    if (!item2024) return byDefinition;
    const rulesOf = (entry: T | undefined) => foundry.utils.getProperty(entry ?? {}, "system.source.rules") as string | undefined;
    const spell2014 = byDefinition ? rulesOf(byDefinition) === "2014" : Boolean(spell.flags?.ddbimporter?.is2014);
    if (!spell2014) return byDefinition;
    const bareName = (name: unknown) => String(name ?? "").replace(/\s*\(Legacy\)\s*$/i, "").trim().toLowerCase();
    const wanted = bareName(spell.flags?.ddbimporter?.originalName ?? spell.name);
    const counterpart = entries.find((entry) => rulesOf(entry) === "2024"
      && bareName(foundry.utils.getProperty(entry, "flags.ddbimporter.originalName") ?? (entry as { name?: string }).name) === wanted);
    return counterpart ?? byDefinition;
  }

  /**
   * Whether one of the enricher's activities already casts this spell at this level. A cast with no
   * level casts the spell at its own level, so it matches DDB casting it at that level (e.g. Airbag
   * Shield's enricher cast once ddb-proxy begins fetching an items spell(s)).
   */
  static enricherCastsSpell(
    activities: I5eActivity[], uuid: string, castAtLevel: number | null | undefined, spellLevel: number | null | undefined,
  ): boolean {
    const effectiveLevel = (level: number | null | undefined) => level ?? spellLevel ?? null;
    return activities.some((existing) => existing.type === "cast"
      && (existing as I5eCastActivity).spell?.uuid === uuid
      && effectiveLevel((existing as I5eCastActivity).spell?.level) === effectiveLevel(castAtLevel));
  }

  // cleared by prepareSpellCompendiumIndex, so a spell replaced between imports is not kept
  static #descriptionSpellIndexCache = new WeakMap<object, { size: number; names: string[]; byName: Map<string, any[]> }>();

  /**
   * The spells compendium's loaded index by bare lowercase spell name ("Fireball (Legacy)" and
   * "Fireball" share one key), memoised per index while its size is unchanged, until the next
   * prepareSpellCompendiumIndex.
   */
  static descriptionSpellIndex(index: Iterable<any> & { size?: number }): { names: string[]; byName: Map<string, any[]> } {
    const cached = DDBItem.#descriptionSpellIndexCache.get(index);
    const size = index.size ?? (Array.isArray(index) ? index.length : undefined);
    if (cached && cached.size === size) return cached;
    const entries = [...index];
    const byName = new Map<string, any[]>();
    for (const entry of entries) {
      // the description text is read with straight apostrophes, so the keys use them too
      const name = String(entry.flags?.ddbimporter?.originalName ?? entry.name ?? "").replace(/\s*\(Legacy\)\s*$/i, "").replace(/[\u2018\u2019]/g, "'").trim();
      if (name === "") continue;
      const key = name.toLowerCase();
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key)!.push(entry);
    }
    const names = [...byName.values()].map((matches) => String(matches[0].flags?.ddbimporter?.originalName ?? matches[0].name).replace(/\s*\(Legacy\)\s*$/i, "").replace(/[\u2018\u2019]/g, "'").trim());
    const result = { size: entries.length, names, byName };
    DDBItem.#descriptionSpellIndexCache.set(index, result);
    return result;
  }

  /**
   * The spell a cast activity casts, by its name: "Fireball (Wand of Fireballs)" and an enricher's
   * "Cast Gate" (Candle of Invocation) cast Fireball and Gate. Apostrophes are straightened to match
   * the description spell index.
   */
  static castActivitySpellName(activity: I5eActivity): string {
    return (activity.name ?? "").replace(/\s*\(.*\)\s*$/, "").replace(/^Cast\s+/, "").replace(/[\u2018\u2019]/g, "'");
  }

  static #USE_COUNTS: Record<string, number> = { once: 1, twice: 2, "three times": 3, "four times": 4, "five times": 5 };

  static #RARITY_ORDER = ["common", "uncommon", "rare", "very rare", "legendary", "artifact"];

  static #useCount(text: string): number | null {
    const words = text.toLowerCase().trim();
    if (DDBItem.#USE_COUNTS[words]) return DDBItem.#USE_COUNTS[words];
    const number = (/^(\d+) times$/).exec(words);
    return number ? Number(number[1]) : null;
  }

  /**
   * How many times the paragraph naming `spellName` lets its property be used ("This property can
   * be used three times, regaining all expended uses daily at dusk", "It can be used to cast this
   * spell three times"), raised by a rarity tier the
   * item meets ("twice (Very Rare+: four times)"); null when the paragraph gives no count.
   */
  static descriptionSpellOwnCount(description: string, spellName: string, rarity: string | null | undefined = null): number | null {
    const names = ItemDescriptionSpells.spellings(spellName).map((name) => utils.escapeRegExp(name)).join("|");
    const namePattern = new RegExp(`(?<![\\w'])(?:${names})(?![\\w'])`, "i");
    const counts = "once|twice|three times|four times|five times|\\d+ times";
    const rank = DDBItem.#RARITY_ORDER.indexOf((rarity ?? "").toLowerCase());
    const paragraphs = description.split(/<\/p>|<\/li>|<\/tr>|<br\s*\/?>|\n/i)
      .map((paragraph) => utils.stripHtml(paragraph.replace(/<\/t[dh]>/gi, " ")).replace(/[‘’]/g, "'"));
    for (const paragraph of paragraphs.filter((text) => namePattern.test(text))) {
      // "It can be used to cast this spell three times" (Crown of the Barrow King) too
      const base = new RegExp(`\\bcan be used (?:to cast (?:this|that|the) spell )?(${counts})\\b`, "i").exec(paragraph);
      if (!base) continue;
      let count = DDBItem.#useCount(base[1]);
      for (const tier of paragraph.matchAll(new RegExp(`\\((uncommon|rare|very rare|legendary)\\+:\\s*(${counts})\\)`, "gi"))) {
        if (rank >= DDBItem.#RARITY_ORDER.indexOf(tier[1].toLowerCase())) count = DDBItem.#useCount(tier[2]) ?? count;
      }
      return count;
    }
    return null;
  }

  /**
   * The paragraphs of an item that prints an "Optional Attunement." heading, split into those the
   * attuned wielder gains (the heading, the "OA: Name." properties it grants, and the unheaded
   * paragraphs continuing either) and the rest. Null when the item has no such heading.
   */
  static optionalAttunementSections(description: string): { attuned: string[]; other: string[] } | null {
    const paragraphs = description.split(/<\/p>|<\/li>|<\/tr>|<br\s*\/?>|\n/i)
      .map((paragraph) => utils.stripHtml(paragraph.replace(/<\/t[dh]>/gi, " ")).replace(/[‘’]/g, "'").replace(/\u00a0/g, " ").trim())
      .filter((paragraph) => paragraph !== "");
    if (!paragraphs.some((paragraph) => (/^Optional Attunement\./i).test(paragraph))) return null;
    const attuned: string[] = [];
    const other: string[] = [];
    let inSection = false;
    for (const paragraph of paragraphs) {
      if ((/^(?:Optional Attunement|OA:\s*[^.]{1,60})\./i).test(paragraph)) {
        inSection = true;
      } else if ((/^[A-Z][\w' -]{0,40}\.\s/).test(paragraph)) {
        // another headed property ("Special Fastenings.") ends the attuned run
        inSection = false;
      }
      (inSection ? attuned : other).push(paragraph);
    }
    return { attuned, other };
  }

  /**
   * Whether a paragraph not naming `spellName` casts a spell under a limit of its own ("You can cast
   * Hideous Laughter ... Once this property is used, it can't be used again until the next dusk"),
   * which shows the item's limits are per property rather than one rule over all its spells. Read
   * from the text, so it holds whether or not that other spell is in the compendium. Only a
   * paragraph scoped to "this property" or "this spell" ("It can be used to cast this spell three
   * times") counts: a general limit that casts nothing ("Once this
   * property of the shield has been used, ...") or covers a list ("Once you use the book to cast a
   * spell, you can't cast that spell again") is not one.
   */
  static descriptionOtherCastHasOwnLimit(description: string, spellName: string): boolean {
    const names = ItemDescriptionSpells.spellings(spellName).map((name) => utils.escapeRegExp(name)).join("|");
    const namePattern = new RegExp(`(?<![\\w'])(?:${names})(?![\\w'])`, "i");
    const limit = /\b(?:can't|cannot)\b[^.]*?\buntil the (?:next|following) (?:dawn|dusk)\b|\bregain(?:s|ing)? all expended uses\b|\bcan be used (?:to cast (?:this|that|the) spell )?(?:once|twice|\w+ times)\b/i;
    return description.split(/<\/p>|<\/li>|<\/tr>|<br\s*\/?>|\n/i)
      .map((paragraph) => utils.stripHtml(paragraph.replace(/<\/t[dh]>/gi, " ")).replace(/[‘’]/g, "'"))
      .some((paragraph) => !namePattern.test(paragraph) && (/\bcast\b/i).test(paragraph)
        && (/\bthis (?:property|spell)\b/i).test(paragraph) && limit.test(paragraph));
  }

  /**
   * The recovery period of a limit the paragraph naming `spellName` puts on it alone ("Once used,
   * this property can't be used again until the next dawn"), or the sentence naming it ("can cast
   * the haste spell on you once per day"); "never" for one cast that never returns ("it can't be
   * used to cast that spell again") or returns after days ("until 10 days have passed"), restored by
   * hand; null when it has none. A daily limit in a sentence that also
   * names one of `otherSpellNames` is shared between them, so it is not read as this spell's own.
   */
  static descriptionSpellOwnLimit(description: string, spellName: string, otherSpellNames: string[] = []): "dawn" | "dusk" | "day" | "never" | null {
    const paragraphs = description.split(/<\/p>|<\/li>|<\/tr>|<br\s*\/?>|\n/i)
      // a table row's cells run together once stripped ("HasteOnce used"), so they are spaced first
      .map((paragraph) => utils.stripHtml(paragraph.replace(/<\/t[dh]>/gi, " ")).replace(/[‘’]/g, "'"));
    // on word boundaries: the Fly spell's paragraph is not one about flying
    const names = ItemDescriptionSpells.spellings(spellName).map((name) => utils.escapeRegExp(name)).join("|");
    const namePattern = new RegExp(`(?<![\\w'])(?:${names})(?![\\w'])`, "i");
    const ownSpellings = new Set(ItemDescriptionSpells.spellings(spellName));
    const otherNames = otherSpellNames
      .flatMap((other) => ItemDescriptionSpells.spellings(other.replace(/\s*\(.*\)\s*$/, "").trim()))
      .filter((other) => other !== "" && !ownSpellings.has(other))
      .map((other) => utils.escapeRegExp(other));
    const otherPattern = otherNames.length > 0
      ? new RegExp(`(?<![\\w'])(?:${otherNames.join("|")})(?![\\w'])`, "i")
      : null;
    // the first naming paragraph is often the item's own name or intro ("Sending Stones come in
    // pairs"), so every paragraph naming the spell is read
    for (const paragraph of paragraphs.filter((text) => namePattern.test(text))) {
      // "on a 1-2, you can't activate this property again until the following dawn" limits only
      // after a bad roll, so the cast stays free
      const limit = (/(?<!\bon an? (?:roll of )?\d+(?:\s*[-\u2013]\s*\d+)?,?\s+(?:you\s+|it\s+)?)\b(?:can't|cannot)\b[^.]*?\buntil the (?:next|following) (dawn|dusk)\b/i).exec(paragraph);
      if (limit) return limit[1].toLowerCase() as "dawn" | "dusk";
      // "This property can be used three times, regaining all expended uses daily at dusk"
      const regain = (/\bregain(?:s|ing)? all expended uses (?:daily )?at (dawn|dusk)\b/i).exec(paragraph);
      if (regain) return regain[1].toLowerCase() as "dawn" | "dusk";
      if ((/\b(?:can't|cannot) be used to cast (?:that|this) spell again\s*[.;]/i).test(paragraph)) return "never";
      // "can't be used again until 10 days have passed": dnd5e has no such period, so the use is
      // restored by hand. Only a limit at or after the sentence casting the spell, and not one after
      // an event ("when the steed drops to 0 hit points, ..."): a figurine's two-day limit on its
      // raven form comes before the spell the raven lets you cast
      const sentences = paragraph.split(/(?<=[.!?])\s+/);
      const castAt = sentences.findIndex((sentence) => namePattern.test(sentence));
      const daysLimited = sentences.some((sentence, index) => index >= castAt
        && !(/^\s*(?:when|whenever|if)\b/i).test(sentence)
        && (/\b(?:can't|cannot)\b[^.]*?\buntil (?:\d+(?:d\d+)?|one|two|three|four|five|six|seven|ten) (?:days|weeks|months|years) (?:have|has) passed\b/i).test(sentence));
      if (daysLimited) return "never";
      // only a sentence naming this spell alone, or "each once per day": "cast ebon tide or
      // dimension door once per day" is one use between both, not one each
      const daily = paragraph.split(/(?<=[.!?])\s+/)
        .some((sentence) => namePattern.test(sentence)
          && ((/\beach once (?:per|a) day\b/i).test(sentence)
            || (!otherPattern?.test(sentence) && (/\bonce (?:per|a|each) day\b/i).test(sentence))));
      if (daily) return "day";
    }
    return null;
  }

  /**
   * The item spell standing in for a spell the description names, shaped like the entries
   * GenericSpellFactory makes from DDB's item spells so #addSpellAsCastActivity builds the cast the
   * same way: the cost as the spell's limited use, the item's DC and the cast level. It is linked to
   * the compendium entry by uuid, as it has no DDB definition id. It takes GenericSpellFactory's
   * "Spell (Item)" name too, which the cast activity is named after.
   */
  static descriptionItemSpell(
    entry: any, spell: IItemDescriptionSpell, definitionId: number, itemName: string, itemCharges: number | null = null,
  ): I5eSpellItem {
    const rules = foundry.utils.getProperty(entry, "system.source.rules");
    const dndbeyond: IParseSpellFlagDataDnDBeyond = {
      lookup: "item",
      lookupId: definitionId,
    };
    if (spell.charges !== null && spell.charges > 0) {
      dndbeyond.spellLimitedUse = {
        name: null,
        statModifierUsesId: null,
        resetType: 0,
        numberUsed: 0,
        minNumberConsumed: spell.charges,
        maxNumberConsumed: spell.maxCharges === null
          ? spell.charges
          : Number.isFinite(spell.maxCharges) ? spell.maxCharges : Math.max(itemCharges ?? spell.charges, spell.charges),
        maxUses: 0,
        operator: 0,
        useProficiencyBonus: false,
        proficiencyBonusOperator: 0,
        resetDice: null,
      };
    }
    if (spell.dc !== null) dndbeyond.dc = spell.dc;
    if (spell.castAtLevel !== null) dndbeyond.castAtLevel = spell.castAtLevel;
    const itemSpell = {
      name: `${spell.name} (${itemName})`,
      type: "spell",
      system: { level: foundry.utils.getProperty(entry, "system.level") ?? null },
      flags: {
        ddbimporter: {
          originalName: spell.name,
          is2014: rules === "2014",
          dndbeyond,
        },
      },
    };
    foundry.utils.setProperty(itemSpell, "flags.ddbimporter.descriptionSpell", true);
    foundry.utils.setProperty(itemSpell, "flags.ddbimporter.descriptionSpellUuid", entry.uuid);
    // "without using charges" / "at will": free even on an item with its own uses
    if (spell.charges === 0) foundry.utils.setProperty(itemSpell, "flags.ddbimporter.descriptionSpellFree", true);
    if (spell.attack !== null) foundry.utils.setProperty(itemSpell, "flags.ddbimporter.descriptionSpellAttack", spell.attack);
    // a stand-in for the parsed spell document, carrying only what the item-spell path reads
    return itemSpell as unknown as I5eSpellItem;
  }

  /**
   * DDB ships an item's spells only once ddb-proxy has seen a character holding it. For a magic item
   * that arrives without any, read the spells its description says it casts and add them to the
   * item spells, so they become cast activities like DDB's own. They are flagged as description
   * spells, which the enricher's shippedItemSpellNames leaves out, so an enricher's own cast of one
   * still gets built and wins. Each links to the spells compendium entry of the item's ruleset when
   * it has one.
   */
  #addDescriptionItemSpells(): void {
    if (!this.ddbDefinition.magic || this.documentType === "container") return;
    if (this.enricher.noDescriptionSpells) return;
    // a meal's spells are benefits of having eaten it, and eating destroys the item that would
    // carry the cast (Dumpleyengs' daydream)
    if (this.isMealTag) return;
    if (DDBItem.spellCarrier(this.ddbName)) return;
    if (DICTIONARY.parsing.itemDescriptionSpells.ignoredItems.includes(this.ddbName)) return;
    const index = this.spellCompendium?.index;
    if (!index) return;
    const definitionId = this.ddbDefinition.id;
    const itemSpells = this.raw.itemSpells ?? [];
    if (itemSpells.some((spell) => spell.flags.ddbimporter?.dndbeyond?.lookup === "item"
      && spell.flags.ddbimporter?.dndbeyond?.lookupId === definitionId)) return;

    const spellIndex = DDBItem.descriptionSpellIndex(index);
    if (spellIndex.names.length === 0) return;
    // a staged item's description repeats every stage; it casts only its own stage's spells
    const stageDescription = Vestige.descriptionAtStage(this.ddbDefinition.description ?? "", this.ddbName);
    const parsed = ItemDescriptionSpells.parse(stageDescription, {
      spellNames: spellIndex.names,
      itemName: this.ddbName,
    });
    const rules = this.is2014 ? "2014" : "2024";
    // the parsed uses first: a staged item's are its own stage's
    const parsedUses = "uses" in this.data.system ? Number(this.data.system.uses?.max ?? 0) || 0 : 0;
    const itemCharges = parsedUses || Number(this.ddbItem.limitedUse?.maxUses ?? 0) || DDBItem.textChargeCount(stageDescription);
    const added: I5eSpellItem[] = [];
    const ignored = this.enricher.ignoredDescriptionSpells.flatMap((name) => ItemDescriptionSpells.spellings(name));
    for (const spell of parsed) {
      if (ignored.includes(spell.name.toLowerCase())) continue;
      const entries = spellIndex.byName.get(spell.name.toLowerCase()) ?? [];
      const entry = entries.find((candidate) => foundry.utils.getProperty(candidate, "system.source.rules") === rules) ?? entries[0];
      if (!entry?.uuid) continue;
      added.push(DDBItem.descriptionItemSpell(entry, spell, definitionId, utils.nameString(this.ddbDefinition.name), itemCharges));
    }
    if (added.length === 0) return;
    logger.debug(`Read ${added.length} spell(s) from the description of ${this.ddbName}`, { parsed });
    this.raw.itemSpells = [...itemSpells, ...added];
    this.#descriptionSpellsAdded = true;
  }

  /**
   * Take this item's description spells out of the item spells again: the list is the character's,
   * and an entry left there would land on the actor as a stand-alone spell.
   */
  #removeDescriptionItemSpells(): void {
    if (!this.raw?.itemSpells) return;
    const definitionId = this.ddbDefinition.id;
    this.raw.itemSpells = this.raw.itemSpells.filter((spell) => !(
      foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpell")
      && spell.flags.ddbimporter?.dndbeyond?.lookupId === definitionId
    ));
  }

  /**
   * The uses and consumption of an item spell's cast: its own per-spell uses, the item's uses or
   * charges, or nothing for a cantrip or a free spell. A per-spell cast clears the item's uses, and a
   * one-off cast marks the item to retain its activity's spent use.
   */
  #itemSpellCastConsumption(
    spell: I5eSpellItem, spellData: ReturnType<typeof MagicItemMaker.buildMagicItemSpell>, otherLeveledSpellNames: string[],
  ): {
    generateActivityUses: boolean;
    usesOverride: I5eSystemLimitedUses;
    consumptionOverride: I5eActivityConsumption;
  } {
    const usesOverride = {
      spent: 0,
      recovery: [] as I5eSystemLimitedUsesRecovery[],
      max: "",
    } satisfies I5eSystemLimitedUses;
    // on an item keeping its charge pool, a spell the description gives a charge cost spends the
    // pool; the others keep their own per-spell uses
    const descriptionSpell = Boolean(foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpell"));
    const spendsPool = this.#keepChargePool
      && descriptionSpell
      && Number(spellData.limitedUse?.minNumberConsumed ?? 0) > 0;
    // DDB gives the spells of an item with its own uses (a once-a-day Blackrazor, Sword of Kas) a
    // cost of 1; a description spell whose text names no cost gets the same, or it would be free.
    // A cantrip is the exception: at will beside the charges (Ring of Shooting Stars' Light).
    const itemUsesMax = "uses" in this.data.system ? String(this.data.system.uses?.max ?? "").trim() : "";
    const uncosted = descriptionSpell
      && !spellData.limitedUse
      && !foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpellFree")
      && spell.system?.level !== 0;
    // a spell whose own paragraph limits it ("Once used, this property can't be used again until
    // the next dawn", Wave's Globe of Invulnerability, Blackrazor's Haste) is cast from its own
    // use, not a larger pool beside it; an item whose single use is that limit spends the use
    const stageDescription = Vestige.descriptionAtStage(this.ddbDefinition.description ?? "", this.ddbName);
    // on a per-spell item, where DDB's single use only marks that limits are per property, a
    // description spell's own paragraph still sets its limit and count ("This property can be used
    // three times, regaining all expended uses daily at dusk")
    const perSpellDescription = descriptionSpell && this.perSpell.isPerSpell;
    const ownLimit = uncosted && (perSpellDescription || (itemUsesMax !== "1" && !this.perSpell.isPerSpell))
      ? DDBItem.descriptionSpellOwnLimit(
        stageDescription,
        spellData.name,
        // a shared daily limit is spent from the item's uses; an item without uses (DDB sent no
        // limited use) gives each spell its own, one cast too many rather than unlimited
        ["", "0"].includes(itemUsesMax) || perSpellDescription ? [] : otherLeveledSpellNames,
      )
      : null;
    const ownCount = uncosted ? DDBItem.descriptionSpellOwnCount(stageDescription, spellData.name, this.ddbDefinition.rarity) : null;
    // a per-spell item's property with no limit of its own, beside casting properties whose
    // paragraphs carry theirs, is cast at will (the Marotte of the Lord of Fools' False Life)
    const perSpellFree = perSpellDescription && uncosted && ownLimit === null && ownCount === null
      && (DDBItem.descriptionOtherCastHasOwnLimit(stageDescription, spellData.name)
        || otherLeveledSpellNames.some((other) => DDBItem.descriptionSpellOwnLimit(stageDescription, other.replace(/\s*\(.*\)\s*$/, "").trim()) !== null));
    const spendsItemUse = uncosted && !ownLimit && !perSpellFree && !["", "0"].includes(itemUsesMax);
    // an item's cantrip is always at will, even beside once-a-day spells or a charge cost DDB gives
    // it (Gloves of Mimicry's Mage Hand)
    const cantrip = spell.system?.level === 0;
    // a description spell cast "at will" stays free on an item whose other property is once a day
    // (Eye of Dendallen's See Invisibility beside its familiar's dusk limit)
    const freeDescriptionSpell = descriptionSpell && Boolean(foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpellFree"));
    // DDB's spell spends an item use the item doesn't have (Night Caller's "can't do so again until
    // 7 days have passed"), and dnd5e refuses a spend from an empty pool, so the cast gets one use
    // of its own, recovered by hand: no rest period matches a weekly recharge
    const charges = DDBItem.itemSpellChargeCost(spellData.limitedUse, this.actionData.consumptionValue);
    const enricherOverride = this.enricher.override;
    const enricherPool = Boolean(enricherOverride?.uses)
      || Boolean(foundry.utils.getProperty(foundry.utils.expandObject(enricherOverride?.data ?? {}), "system.uses.max"));
    const poollessSpend = !cantrip && !descriptionSpell && !this.perSpell.isPerSpell && ownLimit === null
      && Boolean(spellData.limitedUse) && !Number(spellData.limitedUse?.maxUses) && charges.cost > 0
      && ["", "0"].includes(itemUsesMax) && !enricherPool;
    const generateActivityUses = !cantrip && !freeDescriptionSpell && !perSpellFree
      && ((this.perSpell.isPerSpell && !spendsPool) || ownLimit !== null || poollessSpend);
    const consumptionOverride = {
      spellSlot: false,
      targets: [] as I5eConsumptionTarget[],
      scaling: {
        allowed: false as boolean,
        max: "",
      },
    } satisfies I5eActivityConsumption;

    // a cast without a pool leaves the item's uses alone: an enricher may still build a pool and read
    // the spent count from them
    if (generateActivityUses && !ownLimit && !poollessSpend && "uses" in this.data.system && !this.#keepChargePool) {
      this.data.system.uses = foundry.utils.deepClone(usesOverride);
    }

    const reset = this.#getSpellReset();

    if (generateActivityUses) {
      // spells manage charges; a cast without a pool gets enough for one cast, not a guess at DDB's range
      usesOverride.max = poollessSpend ? `${charges.min ?? charges.max ?? 1}` : `${ownCount ?? charges.max ?? 1}`;
      // a one-off cast ("can't be used to cast that spell again") never recovers, so its spent use
      // has to survive a re-import
      if ((ownLimit === "never" || poollessSpend) && foundry.utils.getProperty(this.data, "flags.ddbimporter.retainActivityUseSpent") === undefined) {
        foundry.utils.setProperty(this.data, "flags.ddbimporter.retainActivityUseSpent", true);
      }
      if (ownLimit !== "never" && !poollessSpend) {
        usesOverride.recovery.push({
          // the per-spell sentence's reset wins over the item's own (Crown of Deep Winter's spell is once
          // per dawn, its other property once per rest)
          period: ownLimit
            ?? (this.perSpell.isPerSpell ? DDBItem.perSpellResetPeriod(stageDescription) : null)
            ?? reset.period
            ?? null,
          type: "recoverAll",
        });
      }
    }

    const activityConsumptionTarget: I5eConsumptionTarget | null = generateActivityUses
      ? {
        type: "activityUses",
        target: "",
        value: `${charges.min ?? charges.max ?? 1}`,
        scaling: {},
      }
      : !cantrip && (spellData.limitedUse || spendsItemUse)
        ? {
          type: "itemUses",
          target: "",
          value: `${charges.cost}`,
          scaling: {
            mode: charges.variable ? "amount" : "",
            formula: "",
          },
        }
        : null;

    // the item text describes extra charges for any spell it grants, so only a real DDB cost
    // range may scale: a fixed-cost spell on the same staff must not. A per-spell item's casts spend
    // their own single use, except one spending the charge pool the item keeps beside them.
    const scalingAllowed = (!this.perSpell.isPerSpell || spendsPool)
      && charges.variable
      && DDBItem.textScalesSpellCharges(Vestige.descriptionAtStage(this.ddbDefinition.description ?? "", this.ddbName));

    if (activityConsumptionTarget) {
      consumptionOverride.targets = [activityConsumptionTarget];
    }

    if (scalingAllowed && charges.min !== null && charges.max !== null) {
      consumptionOverride.scaling.allowed = true;
      consumptionOverride.scaling.max = DDBItem.itemSpellChargeScalingMax(charges.min, charges.max);
    }

    return { generateActivityUses, usesOverride, consumptionOverride };
  }

  /** The spell's own name, without the item suffix or the legacy marker, with straight apostrophes. */
  static missingSpellName(spell: I5eSpellItem): string {
    return String(spell.flags?.ddbimporter?.originalName ?? spell.name).replace(/\s*\(Legacy\)\s*$/i, "")
      .replace(/[\u2018\u2019]/g, "'").trim();
  }

  /**
   * Whether the enricher already covers a spell the compendium lacks: its own "Cast <Spell>" fallback,
   * or a cast it linked to the spell by name at the same level. An unlinked enricher cast does not
   * count; it goes once the missing spell's fallback exists (#convertMissingSpellCasts).
   */
  #missingSpellCovered(spell: I5eSpellItem): boolean {
    const key = DDBItem.missingSpellName(spell).toLowerCase();
    const castAtLevel = foundry.utils.getProperty(spell, "flags.ddbimporter.dndbeyond.castAtLevel") as number | null | undefined;
    const effectiveLevel = (level: number | null | undefined) => level ?? spell.system?.level ?? null;
    const activities = Object.values((foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivity>);
    return activities.some((activity) => {
      if (activity.type !== "cast") return (activity.name ?? "").replace(/[\u2018\u2019]/g, "'").trim().toLowerCase() === `cast ${key}`;
      const cast = activity as I5eCastActivity;
      return Boolean(cast.spell?.uuid)
        && DDBItem.castActivitySpellName(cast).trim().toLowerCase() === key
        && effectiveLevel(cast.spell?.level) === effectiveLevel(castAtLevel);
    });
  }

  async #addSpellAsCastActivity(spell: I5eSpellItem, otherSpellNames: string[] = [], otherLeveledSpellNames: string[] = []) {
    logger.debug(`Adding spell ${spell.name} to item as spell link ${this.data.name}`);
    const spellData = MagicItemMaker.buildMagicItemSpell(this.magicChargeType, spell);

    const compendiumSpell = this.spellCompendium?.index
      ? DDBItem.itemSpellCompendiumEntry(this.spellCompendium.index, spell, this.is2024)
      : undefined;
    // a 2014 item spell relinked to its 2024 printing drops the legacy marker from the activity name
    const relinked2024 = Boolean(compendiumSpell)
      && foundry.utils.getProperty(compendiumSpell!, "system.source.rules") === "2024"
      && Boolean(spell.flags?.ddbimporter?.is2014);
    // a character import suffixes a 2014 spell's name when 2024 spells are kept; on an item's cast
    // the suffix follows its own setting
    const legacySuffix = this.isMuncher || utils.getSetting<boolean>("character-update-policy-item-spell-legacy-postfix");
    const { idName, activityName } = DDBItem.castActivityNames(spell.name, { relinked2024, legacySuffix });

    if (!compendiumSpell) {
      logger.warn(`Missing Spell ${spell.name} from Spells Compendium, please Munch Spells`, {
        spell,
        definitionId: foundry.utils.getProperty(spell, "flags.ddbimporter.definitionId"),
      });
      foundry.utils.setProperty(spell, "flags.ddbimporter.removeSpell", false);
      // an unlinked cast stands in, settled by the enricher's cast helpers, and becomes a utility
      // after its cleanup (#convertMissingSpellCasts)
      if (this.documentType === "container" || this.#missingSpellCovered(spell)) return false;
    }

    const challenge: NonNullable<I5eActivitySpell["challenge"]> = {
      attack: undefined,
      save: undefined,
      override: false,
    };
    const ignoredProperties: I5eActivityCastSpellProperties[] = ["vocal", "somatic", "material"];
    // ignoring concentration on a spell that never needed it is harmless, so a loose match is fine
    if (DDBItem.spellIgnoresConcentration(this.ddbDefinition.description ?? "", spell.name, otherSpellNames)) {
      ignoredProperties.push("concentration");
    }
    const spellOverride: I5eActivitySpell = {
      uuid: compendiumSpell?.uuid ?? "",
      properties: ignoredProperties,
      level: null,
      challenge,
      spellbook: true,
    };

    const castAtLevel = foundry.utils.getProperty(spell, "flags.ddbimporter.dndbeyond.castAtLevel") as number | null | undefined;
    // The enricher's activities are already on the item. One that casts this spell at the same
    // level owns it (Precipit's casts exist only in their state, as enchantment riders), so a
    // second cast here would duplicate it, outside any state.
    const existingActivities = Object.values(foundry.utils.getProperty(this.data, "system.activities") ?? {}) as I5eActivity[];
    // a spell read from the description gives way to any enricher cast of it, whatever its level:
    // the enricher's list is the hand-checked one
    const enricherCast = !compendiumSpell
      ? false
      : foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpell")
        ? existingActivities.some((existing) => existing.type === "cast" && (existing as I5eCastActivity).spell?.uuid === compendiumSpell.uuid)
        : DDBItem.enricherCastsSpell(existingActivities, compendiumSpell.uuid, castAtLevel, spell.system?.level);
    if (enricherCast) {
      foundry.utils.setProperty(spell, "flags.ddbimporter.removeSpell", true);
      return true;
    }

    const { generateActivityUses, usesOverride, consumptionOverride } = this.#itemSpellCastConsumption(
      spell, spellData, otherLeveledSpellNames,
    );

    const saveDCOverride = foundry.utils.getProperty(spell, "flags.ddbimporter.dndbeyond.dc") as number ?? null;
    if (Number.isInteger(parseInt(String(saveDCOverride)))) {
      challenge.save = String(parseInt(String(saveDCOverride)));
      challenge.override = true;
    }
    // a fixed attack bonus the description prints; DDB's item spells carry none
    const attackOverride = foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpellAttack") as number | undefined;
    if (Number.isInteger(attackOverride)) {
      challenge.attack = String(attackOverride);
      challenge.override = true;
    }

    // a cantrip scales with the caster's level, never its slot: "cast at 5th level" is a fixed tier
    // only an enricher can build (Wand of Winter)
    if (foundry.utils.hasProperty(spell, "flags.ddbimporter.dndbeyond.castAtLevel") && spell.system?.level !== 0) {
      // castData.level =  Number.parseInt(spellData.level);
      spellOverride.level = foundry.utils.getProperty(spell, "flags.ddbimporter.dndbeyond.castAtLevel") as number;
    }

    const options: TDDBActivityBuildOptions = {
      spellOverride,
      generateConsumption: true,
      generateUses: generateActivityUses,
      usesOverride,
      consumptionOverride,
      generateActivation: false,
      generateTarget: false,
      generateDuration: false,
      generateRange: false,
    };

    const activity = this._getCastActivity({ name: idName }, options);
    activity.data.name = activityName;
    // The id is stubbed from the activity name, which on a long item name shortens every word to two
    // letters, so "Command (Halberd of Throne's Command)" and "Compulsion (...)" both came out as
    // castCoHaOfThCoLe and the second cast replaced the first. Only a clash gets a new id, so items
    // without one keep their ids across re-imports.
    const existingIds = new Set(Object.keys(foundry.utils.getProperty(this.data, "system.activities") ?? {}));
    if (activity.data._id) activity.data._id = DDBItem.uniqueCastActivityId(activity.data._id, idName, existingIds);

    await this.enricher.customFunction({
      name: spellData.name,
      activity: activity,
    });

    // console.warn(`Spell Activity or ${this.name}`, {
    //   activity,
    //   castData: spellOverride,
    //   options,
    //   spell,
    //   spellData,
    //   this: this,
    // });

    if (!compendiumSpell) {
      const activation = spell.system?.activation;
      foundry.utils.setProperty(activity.data, "flags.ddbimporter.missingSpell", {
        name: DDBItem.missingSpellName(spell),
        baseLevel: spell.system?.level ?? null,
        activation: { type: activation?.type || "action", value: activation?.value ?? 1, condition: activation?.condition ?? "" },
      });
    }

    this.activities.push(activity);
    foundry.utils.setProperty(this.data, `system.activities.${activity.data._id}`, activity.data);
    if (activity.data._id) {
      if (compendiumSpell) this.#itemSpellCastIds.push(activity.data._id);
      else this.#missingSpellCastIds.push(activity.data._id);
    }

    if (compendiumSpell) foundry.utils.setProperty(spell, "flags.ddbimporter.removeSpell", true);
    return true;

  }

  /**
   * Turns every cast left without a spell into a "Cast <Spell>" utility, since a cast without a spell
   * throws when used: a spell DDB ships that the compendium lacks (built as a cast marked
   * `missingSpell`, so the enricher's cast corrections settled it like any other), and an enricher's
   * own cast the compendium could not link. The utility keeps the cast's id, uses, consumption and
   * activation, so the cast that replaces it once the spell is munched takes its id and its spent
   * use. Where the enricher has its own cast of a shipped spell, that one (with its activation,
   * targeting and rider links) stands and DDB's goes.
   */
  #convertMissingSpellCasts(): void {
    if (!this.data?.system || !("activities" in this.data.system)) return;
    const activities = (this.data.system.activities ?? {}) as Record<string, I5eActivity>;
    interface IMissingSpell {
      name: string;
      baseLevel?: number | null;
      activation: { type: TActivationCost; value: number | null; condition: string };
    }
    const missingOf = (activity: I5eActivity) =>
      foundry.utils.getProperty(activity, "flags.ddbimporter.missingSpell") as IMissingSpell | undefined;
    const dropMarker = (activity: I5eActivity) => {
      delete (activity.flags?.ddbimporter as Record<string, unknown> | undefined)?.missingSpell;
    };
    const spellName = (activity: I5eActivity) => missingOf(activity)?.name ?? DDBItem.castActivitySpellName(activity).trim();
    const level = (activity: I5eActivity) => (activity as I5eCastActivity).spell?.level ?? null;
    const unlinked = Object.entries(activities)
      .filter(([, activity]) => activity.type === "cast" && !(activity as I5eCastActivity).spell?.uuid);
    for (const activity of Object.values(activities)) {
      if (activity.type === "cast" && (activity as I5eCastActivity).spell?.uuid) dropMarker(activity);
    }

    // levels compare as cast, a null one being the spell's own level, which the authored cast shares
    // with DDB's; each authored cast stands in for one of DDB's
    const shippedActivation = new Map<string, IMissingSpell["activation"]>();
    for (const [id, activity] of unlinked) {
      const missing = missingOf(activity);
      if (!missing) continue;
      const effective = (other: I5eActivity) => level(other) ?? missing.baseLevel ?? null;
      const own = unlinked.find(([otherId, other]) => otherId !== id && !missingOf(other)
        && !shippedActivation.has(otherId)
        && spellName(other).toLowerCase() === missing.name.toLowerCase()
        && (effective(other) === null || effective(activity) === null || effective(other) === effective(activity)));
      if (!own) continue;
      shippedActivation.set(own[0], missing.activation);
      delete activities[id];
    }

    for (const [id, activity] of unlinked) {
      if (!activities[id]) continue;
      const cast = activity as I5eCastActivity;
      const missing = missingOf(cast);
      dropMarker(cast);
      const spell = spellName(cast);
      const fallbackActivation = missing?.activation ?? shippedActivation.get(id) ?? { type: "action" as TActivationCost, value: 1, condition: "" };
      const challenge = cast.spell?.challenge;
      const fixed = [
        challenge?.override && challenge.attack ? `+${String(challenge.attack).replace(/^\+/, "")} to hit` : "",
        challenge?.override && challenge.save ? `save DC ${challenge.save}` : "",
      ].filter(Boolean).join(", ");
      const castLevel = cast.spell?.level ? ` at level ${cast.spell.level}` : "";
      const ownActivation = cast.activation?.override ? cast.activation : null;
      const { spell: _spell, ...rest } = cast;
      activities[id] = {
        ...rest,
        type: "utility",
        name: (/^Cast\s/).test(cast.name ?? "") ? cast.name : `Cast ${cast.name || spell}`,
        activation: {
          type: ownActivation?.type ?? fallbackActivation.type,
          value: ownActivation?.value ?? fallbackActivation.value,
          // the spell's own trigger (a reaction's) follows, unless the enricher set its own activation
          condition: [`Cast ${spell}${castLevel}${fixed ? ` (${fixed})` : ""}`, ownActivation ? ownActivation.condition : fallbackActivation.condition]
            .filter(Boolean).join(": "),
          override: true,
        },
        roll: { formula: "", name: "", prompt: false, visible: false },
        visibility: { ...(cast.visibility ?? {}), requireMagic: true },
        flags: foundry.utils.mergeObject(cast.flags ?? {}, {
          ddbimporter: { castSpell: { name: spell, level: cast.spell?.level ?? null } },
        }, { inplace: false }),
      } as I5eActivity;
    }
  }

  /**
   * A generic spell carrier (Spell Scroll, Spellwrought Tattoo, Enspelled item, Spell Gem) casts
   * the spell its name holds, as dnd5e's createScrollFromCompendiumSpell builds it: one cast
   * activity linked to the spells compendium, spending one use when the item has uses, with the
   * scroll table's DC and attack bonus for the cast level. The level comes from the name, then
   * from DDB's own name ("Spell Scroll (Level 5)", "Spellwrought Tattoo, 5th level"), and is never
   * below the spell's own. A carrier that holds one casting DDB gives no uses for (Spell Gem) gets
   * a single use for the cast to spend, and one with its own activation (the gem's action) casts
   * with that instead of the spell's casting time. A carrier DDB already gave a spell (the named
   * "Spell Scroll of Fireball") keeps that cast.
   */
  #addNamedCarrierSpell(): boolean {
    const carrier = DDBItem.spellCarrier(this.ddbName);
    if (!carrier || !this.spellCompendium?.index) return false;
    const activities = (foundry.utils.getProperty(this.data, "system.activities") ?? {}) as Record<string, I5eActivity>;
    if (Object.entries(activities).some(([id, activity]) => activity.type === "cast" && !this.#missingSpellCastIds.includes(id))) return false;

    // after the names the item's own name gives, the spells DDB shipped whose ids the compendium did
    // not hold: DDB's own named record ("Spell Scroll of Fireball") gives no candidate once its name
    // is stripped, and a nickname gives one that may not exist
    const shippedNames = this.#missingSpellCastIds
      .map((id) => (foundry.utils.getProperty(activities[id] ?? {}, "flags.ddbimporter.missingSpell.name") as string | undefined) ?? "")
      .filter((name) => name !== "");
    const candidates = [...new Set([...DDBItem.carrierSpellCandidates(this.name, this.ddbName, carrier), ...shippedNames])];
    if (candidates.length === 0) return false;
    const entry = DDBItem.carrierSpellEntry(this.spellCompendium.index, candidates, this.is2024);
    if (!entry) {
      // DDB's own catalogue names some carriers by variant ("Spell Gem (Obsidian)"), which hold
      // no spell until a user names one, so only a renamed carrier is worth a warning
      const message = `${this.name}: no spell named "${candidates[0]}" in the spells compendium, so it has no cast activity. Munch the spell, or name the item after it ("Spell Scroll of Fireball").`;
      if (utils.nameString(this.name) === this.ddbName) logger.debug(message, { candidates });
      else logger.warn(message, { candidates });
      return false;
    }

    const spellLevel = foundry.utils.getProperty(entry, "system.level") as number | undefined;
    const namedLevel = DDBItem.spellLevelAnnotation(this.name)
      ?? DDBItem.scrollSpellLevel(this.ddbName)
      ?? DDBItem.tattooSpellLevel(this.ddbName);
    const castLevel = spellLevel === undefined
      ? namedLevel
      : Math.max(namedLevel ?? spellLevel, spellLevel);
    const values = castLevel === null
      ? null
      : DDBItem.carrierSpellChallenge(
        castLevel,
        this.ddbDefinition.description ?? "",
        carrier,
        CONFIG.DND5E.spellScrollValues,
      );

    const spellOverride: I5eActivitySpell = {
      uuid: entry.uuid,
      properties: [...carrier.ignoredProperties],
      level: castLevel,
      challenge: {
        attack: values ? `${values.bonus}` : undefined,
        save: values ? `${values.dc}` : undefined,
        override: values !== null,
      },
      spellbook: true,
    };
    // the stored spell is expended by the cast; the item itself stays (a gem can be imbued again)
    if (carrier.singleUse && !foundry.utils.getProperty(this.data, "system.uses.max") && "uses" in this.data.system) {
      this.data.system.uses = { spent: 0, max: "1", recovery: [], autoDestroy: false };
    }
    const hasUses = Boolean(foundry.utils.getProperty(this.data, "system.uses.max"));
    const consumptionOverride = {
      spellSlot: false,
      targets: hasUses ? [{ type: "itemUses", target: "", value: "1", scaling: {} }] as I5eConsumptionTarget[] : [],
      scaling: { allowed: false, max: "" },
    } satisfies I5eActivityConsumption;

    const activityName = String(foundry.utils.getProperty(entry, "flags.ddbimporter.originalName") ?? entry.name)
      .replace(/\s*\(Legacy\)\s*$/i, "");
    const activity = this._getCastActivity({ name: activityName }, {
      spellOverride,
      generateConsumption: true,
      consumptionOverride,
      generateUses: false,
      generateActivation: Boolean(carrier.activation),
      ...(carrier.activation ? { activationOverride: { type: carrier.activation, value: 1, condition: "" } } : {}),
      generateTarget: false,
      generateDuration: false,
      generateRange: false,
    });
    const existingIds = new Set(Object.keys(activities));
    if (activity.data._id) activity.data._id = DDBItem.uniqueCastActivityId(activity.data._id, activityName, existingIds);

    // the bare "use the item" activity the parser built from DDB's activation (the tattoo's
    // special use, the gem's action) only duplicates the cast
    for (const [id, existing] of Object.entries(activities)) {
      if (existing.type !== "utility" || existing.name || (existing.effects ?? []).length > 0) continue;
      if ((existing as I5eUtilityActivity).roll?.formula) continue;
      delete activities[id];
      this.activities = this.activities.filter((parsed) => parsed.data?._id !== id);
    }

    this.activities.push(activity);
    foundry.utils.setProperty(this.data, `system.activities.${activity.data._id}`, activity.data);

    if (carrier.kind === "scroll" && spellLevel !== undefined && castLevel !== null) {
      foundry.utils.setProperty(this.data, "flags.dnd5e.spellLevel", { base: spellLevel, value: castLevel });
    }
    logger.debug(`${this.name} casts ${activityName} at level ${castLevel}`, { uuid: entry.uuid, candidates });
    return true;
  }

  /**
   * With per-spell charges the item keeps no uses, so nothing may still spend them. The unnamed
   * activity the parser built from DDB's activation (Cloak of the Bat, Driftglobe) only duplicates
   * the cast activities and goes; a named property that is not a cast (Whelm's shockwave "Save")
   * gets its own once-per-reset use instead, recovering as the item's uses did (Crown of Deep Winter's
   * short rest property beside its once-a-dawn spell), or as the spells do when the item had none.
   */
  /**
   * Whether the item's uses are only one description spell's own count read as the item's ("This
   * property can be used three times" is the sole count in the text, in that spell's paragraph, and
   * the text states no charge pool, and the paragraph gives it a reset). The cast takes that count
   * as its own uses, so the item keeps
   * none and its other properties spend nothing (Lantern of the Chained Reaper's Detect Magic and
   * flame, Mask of Lethica Nightborne's Balm of Midnight).
   */
  #usesAreOneSpellsCount(itemSpells: I5eSpellItem[], usesMax: string): boolean {
    const count = Number(usesMax);
    if (this.#keepChargePool || !Number.isInteger(count) || count < 2) return false;
    const description = Vestige.descriptionAtStage(this.ddbDefinition.description ?? "", this.ddbName);
    if (DDBItem.textStatesChargePool(description)) return false;
    const useCount = /\bcan be used (?:to cast (?:this|that|the) spell )?(?:once|twice|\w+ times)\b/gi;
    const countParagraphs = description.split(/<\/p>|<\/li>|<\/tr>|<br\s*\/?>|\n/i)
      .map((paragraph) => utils.stripHtml(paragraph.replace(/<\/t[dh]>/gi, " ")).replace(/[‘’]/g, "'"))
      .filter((paragraph) => [...paragraph.matchAll(useCount)].length > 0);
    if (countParagraphs.length !== 1 || [...countParagraphs[0].matchAll(useCount)].length !== 1) return false;
    const spellNames = itemSpells.map((spell) => String(spell.flags.ddbimporter?.originalName ?? spell.name));
    // a count in a paragraph naming two of the item's spells is a pool they share
    const named = spellNames.filter((name) => {
      const names = ItemDescriptionSpells.spellings(name).map((spelling) => utils.escapeRegExp(spelling)).join("|");
      return new RegExp(`(?<![\\w'])(?:${names})(?![\\w'])`, "i").test(countParagraphs[0]);
    });
    if (named.length !== 1) return false;
    const spell = itemSpells[spellNames.indexOf(named[0])];
    // the cast takes the count only with a limit of its own ("regaining all expended uses daily at
    // dusk"); a count that never returns (Chime of Opening's ten uses) or one whose reset the cast
    // does not read stays the item's, spent by the cast
    const others = this.perSpell.isPerSpell ? [] : spellNames.filter((name) => name !== named[0]);
    return Boolean(foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpell"))
      && !spell.flags.ddbimporter?.dndbeyond?.spellLimitedUse
      && DDBItem.descriptionSpellOwnCount(description, named[0], this.ddbDefinition.rarity) === count
      && DDBItem.descriptionSpellOwnLimit(description, named[0], others) !== null;
  }

  #movePerSpellUsesOffItem(itemPeriod?: TLimitedUsePeriod) {
    if (!("activities" in this.data.system)) return;
    const activities = this.data.system.activities as Record<string, I5eActivity>;
    if (!Object.values(activities).some((activity) => activity.type === "cast")) return;
    const spendsItemUses = (activity: I5eActivity) => (activity.consumption?.targets ?? [])
      .some((target) => target.type === "itemUses" && !target.target);
    const period = itemPeriod ?? this.#getSpellReset().period;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "cast" || !spendsItemUses(activity)) continue;
      if (!activity.name && activity.type === "utility" && (activity.effects ?? []).length === 0) {
        delete activities[id];
        continue;
      }
      activity.uses = {
        spent: 0,
        max: "1",
        recovery: period ? [{ period, type: "recoverAll" }] : [],
      };
      foundry.utils.setProperty(activity, "consumption.targets", (activity.consumption?.targets ?? []).map((target) =>
        target.type === "itemUses" && !target.target
          ? { ...target, type: "activityUses", value: "1" }
          : target,
      ));
    }
  }

  /**
   * Whether a potion's text makes drinking it the spell itself: "When you drink this potion, you
   * gain the effect of the Haste spell", "...you gain the "enlarge" effect of the Enlarge/Reduce
   * spell", "...you can cast the level 3 version of the Animal Friendship spell".
   */
  static isSpellPotionText(description: string): boolean {
    return DDBItem.spellPotionSentence(description) !== null;
  }

  /**
   * The sentence that makes a potion's drink the spell, up to its full stop (so with any "(no
   * Concentration required)" and the duration it gives), or null; a grant "at will" is a casting
   * window, not one cast, and gives none.
   */
  static spellPotionSentence(description: string): string | null {
    const text = (description ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    const sentence = text.match(/when you drink this potion, you (?:gain the\b[^.]*?\beffects? of|can cast)\b[^.]*?\bspell\b[^.]*/i)?.[0];
    if (!sentence || (/\bat will\b/i).test(sentence)) return null;
    return sentence;
  }

  /**
   * The id of a spell potion's drink that its one cast can take over: a potion whose text casts the
   * spell, with only the cast and an unnamed utility spending the potion. Null otherwise.
   */
  static spellPotionDrinkId(data: I5eInventoryItem, castId: string, description: string): string | null {
    if (foundry.utils.getProperty(data, "system.type.value") !== "potion") return null;
    if (!DDBItem.spellPotionSentence(description)) return null;
    const activities = foundry.utils.getProperty(data, "system.activities") as Record<string, I5eActivity> | undefined;
    if (!activities || activities[castId]?.type !== "cast") return null;
    const others = Object.entries(activities).filter(([id]) => id !== castId);
    if (others.length !== 1) return null;
    const [drinkId, drink] = others[0];
    const spendsPotion = (drink.consumption?.targets ?? []).some((target) => target.type === "itemUses" && !target.target);
    return drink.type !== "utility" || drink.name || !spendsPotion ? null : drinkId;
  }

  /**
   * A potion whose drink is a spell is one cast that spends the potion, as the official potions
   * are (Potion of Speed, Potion of Clairvoyance): the parser's bare drink utility goes, and the
   * cast takes its activation (a Bonus Action under the 2024 rules), its consumption of the
   * potion and, when the potion waives the spell's concentration, its duration (a rolled one, "for
   * 1d4 hours", as a special duration). An effect only the drink
   * applied goes with it, since the spell's own effect replaces it; a cast carries no effects.
   * Only a potion whose sole other activity is that drink is reshaped. Returns the removed drink's
   * id, or null when the item is left alone.
   */
  static foldSpellPotionDrink(data: I5eInventoryItem, castId: string, description: string): string | null {
    const drinkId = DDBItem.spellPotionDrinkId(data, castId, description);
    if (!drinkId) return null;
    const sentence = DDBItem.spellPotionSentence(description) ?? "";
    const activities = foundry.utils.getProperty(data, "system.activities") as Record<string, I5eActivity>;
    const cast = activities[castId] as I5eCastActivity;
    const drink = activities[drinkId];

    const activation = drink.activation;
    if (activation?.type) {
      foundry.utils.setProperty(cast, "activation", {
        type: activation.type,
        value: activation.value ?? null,
        condition: activation.condition ?? "",
        override: true,
      });
    }
    // only the spell sentence's own duration ("gaseous form spell for 10 minutes"): other sentences
    // give other times ("tussles your hair for 1 hour"), and with none the spell's duration stands
    const fixedMatch = sentence.match(/\bfor (\d+) (minute|hour|day)s?\b/i);
    const duration = fixedMatch
      ? { value: fixedMatch[1], units: fixedMatch[2].toLowerCase() as TDurationUnit }
      : null;
    // dnd5e turns a duration override into a concentration change on the cached spell, so the
    // duration is only taken when the potion already waives the spell's concentration
    const concentrationWaived = (cast.spell?.properties ?? []).includes("concentration");
    // a rolled duration ("for 1d4 hours") cannot be a duration value, so the cast shows it as special
    const rolledDuration = sentence.match(/\bfor (\d*d\d+ (?:minutes?|hours?|days?))\b/i)?.[1];
    if (!concentrationWaived) {
      // the spell's own duration and concentration stand
    } else if (rolledDuration) {
      foundry.utils.setProperty(cast, "duration", {
        value: "",
        units: "spec",
        special: rolledDuration,
        concentration: false,
        override: true,
      });
    } else if (duration?.units && ["minute", "hour", "day"].includes(duration.units) && duration.value) {
      foundry.utils.setProperty(cast, "duration", {
        value: duration.value,
        units: duration.units,
        special: "",
        concentration: false,
        override: true,
      });
    }
    const castTargets = cast.consumption?.targets ?? [];
    if (!castTargets.some((target) => target.type === "itemUses") && foundry.utils.getProperty(data, "system.uses.max")) {
      foundry.utils.setProperty(cast, "consumption.targets", [
        ...castTargets,
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }

    const drinkEffectIds = new Set((drink.effects ?? []).map((effect) => effect._id));
    delete activities[drinkId];
    const stillLinked = new Set(Object.values(activities)
      .filter((activity) => activity.type !== "cast")
      .flatMap((activity) => (activity.effects ?? []).map((effect) => effect._id)));
    data.effects = (data.effects ?? []).filter((effect) => effect.transfer
      || !drinkEffectIds.has(effect._id) || stillLinked.has(effect._id));
    // a cast's schema has no effects, so the links the linker gave it lead nowhere
    foundry.utils.setProperty(cast, "effects", []);
    return drinkId;
  }

  /**
   * The item's unnamed default utility (no effect, no roll) spends nothing once a cast spends the
   * item's uses: its use is the cast, so spending from both doubles the cost (Eyes of Charming,
   * Cubic Gate). The activity stays as a description-only one. Returns the ids it freed.
   */
  static freeDuplicateUseUtility(data: I5eInventoryItem): string[] {
    const activities = Object.entries((data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
    const spendsItemUses = (activity: I5eActivity) => (activity.consumption?.targets ?? [])
      .some((target) => target.type === "itemUses" && !target.target);
    if (!activities.some(([, activity]) => activity.type === "cast" && spendsItemUses(activity))) return [];
    const freed: string[] = [];
    for (const [id, activity] of activities) {
      if (activity.type !== "utility" || activity.name || !spendsItemUses(activity)) continue;
      if ((activity.effects ?? []).length > 0) continue;
      if (String(foundry.utils.getProperty(activity, "roll.formula") ?? "").trim() !== "") continue;
      foundry.utils.setProperty(activity, "consumption.targets", (activity.consumption?.targets ?? [])
        .filter((target) => !(target.type === "itemUses" && !target.target)));
      freed.push(id);
    }
    return freed;
  }

  #foldSpellPotionDrink() {
    if (this.perSpell.isPerSpell) return;
    // a spell potion whose spell the compendium lacks keeps its drink, which spends the potion, rather
    // than a "Cast <Spell>" stand-in beside it
    if (this.#itemSpellCastIds.length === 0 && this.#missingSpellCastIds.length === 1) {
      const castId = this.#missingSpellCastIds[0];
      if (!DDBItem.spellPotionDrinkId(this.data, castId, this.ddbDefinition.description ?? "")) return;
      delete (this.data.system as { activities?: Record<string, I5eActivity> }).activities?.[castId];
      this.activities = this.activities.filter((parsed) => parsed.data?._id !== castId);
      this.#missingSpellCastIds = [];
      return;
    }
    if (this.#itemSpellCastIds.length !== 1) return;
    const drinkId = DDBItem.foldSpellPotionDrink(this.data, this.#itemSpellCastIds[0], this.ddbDefinition.description ?? "");
    if (drinkId) this.activities = this.activities.filter((parsed) => parsed.data?._id !== drinkId);
  }

  async #basicMagicItem() {
    if ((/arcane (?:spell )?focus|spellcasting focus/i).test(this.ddbDefinition.description ?? "")) {
      this.data.system.properties = utils.addToProperties(this.data.system.properties, "foc");
    }
    if (!this.ddbDefinition.magic) return;

    // a description spell the enricher already casts is dropped here rather than in the cast
    // builder, so it neither counts as a cast for the per-spell use handling nor keeps the pool
    const enricherCasts = (Object.values(foundry.utils.getProperty(this.data, "system.activities") ?? {}) as I5eActivity[])
      .filter((activity) => activity.type === "cast");
    const enricherCastUuids = new Set(enricherCasts
      .map((activity) => (activity as I5eCastActivity).spell?.uuid)
      .filter((uuid): uuid is string => Boolean(uuid)));
    // by name too: the enricher links its spell in the item's ruleset only, and the description
    // falls back to the other printing when the compendium lacks it. An enricher cast left with no
    // link takes the description's, keeping the enricher's settings.
    const enricherCastsByName = new Map(enricherCasts.map((activity) => [DDBItem.castActivitySpellName(activity).toLowerCase(), activity as I5eCastActivity]));
    const itemSpells = (this.raw.itemSpells ?? []).filter((spell) => {
      if (spell.flags.ddbimporter?.dndbeyond?.lookup !== "item" || spell.flags.ddbimporter?.dndbeyond?.lookupId !== this.ddbDefinition.id) return false;
      // only a description spell is dropped for an enricher's cast; DDB's shipped spells carry no uuid flag
      const descriptionUuid = foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpellUuid") as string | undefined;
      if (!descriptionUuid) return true;
      if (enricherCastUuids.has(descriptionUuid)) return false;
      const name = String(spell.flags.ddbimporter?.originalName ?? "").toLowerCase().replace(/[\u2018\u2019]/g, "'");
      const namedCast = enricherCastsByName.get(name);
      if (!namedCast) return true;
      if (!namedCast.spell?.uuid) foundry.utils.setProperty(namedCast, "spell.uuid", descriptionUuid);
      return false;
    });
    const descriptionSpellsUsed = itemSpells.some((spell) => foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpell"));

    // A pool of several charges beside a spell read from the description belongs to the item's
    // other properties (Gloves of Mimicry's Pinch, Hurricane Lance's wind), so it stays; the casts
    // still carry their own per-spell uses. Only a description that gives the item charges or
    // prices a spell in them shows that: an instrument's seven once-a-day spells read as seven
    // uses but are no pool.
    const usesMax = "uses" in this.data.system ? String(this.data.system.uses?.max ?? "").trim() : "";
    this.#keepChargePool = this.#descriptionSpellsAdded
      && descriptionSpellsUsed
      && !["", "0", "1"].includes(usesMax)
      && (DDBItem.textStatesChargePool(Vestige.descriptionAtStage(this.ddbDefinition.description ?? "", this.ddbName))
        || itemSpells.some((spell) => foundry.utils.getProperty(spell, "flags.ddbimporter.descriptionSpell")
          && Number(spell.flags.ddbimporter?.dndbeyond?.spellLimitedUse?.minNumberConsumed ?? 0) > 0));

    // read before the casts, which clear the item's uses on a per-spell item
    const itemPeriod = "uses" in this.data.system
      ? (this.data.system.uses?.recovery ?? []).find((recovery) => recovery.period)?.period ?? undefined
      : undefined;
    if ("uses" in this.data.system && this.#usesAreOneSpellsCount(itemSpells, usesMax)) {
      // the spent count stays for an enricher that rebuilds the pool from it (itemUses)
      this.data.system.uses = { ...this.data.system.uses, max: "", recovery: [] };
      // a per-spell item's other properties take a use of their own once the casts exist
      // (#movePerSpellUsesOffItem), so only an item with one shared limit drops their spend
      const activities = this.perSpell.isPerSpell
        ? []
        : Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
      for (const activity of activities) {
        const targets = activity.consumption?.targets ?? [];
        if (!targets.some((target) => target.type === "itemUses" && !target.target)) continue;
        foundry.utils.setProperty(activity, "consumption.targets", targets.filter((target) => !(target.type === "itemUses" && !target.target)));
      }
    }
    // every item spell becomes a cast activity linked to the spells compendium; the character
    // parse has already made sure the compendium holds them (ensureItemSpellsInCompendium)
    let castsAdded = 0;
    for (const spell of itemSpells) {
      logger.debug(`Adding spell ${spell.name} to item ${this.data.name}`);
      const others = itemSpells.filter((other) => other !== spell);
      const otherSpellNames = others.map((other) => other.name);
      // a cantrip is at will, so it never shares a leveled spell's daily limit
      const otherLeveledSpellNames = others.filter((other) => other.system?.level !== 0).map((other) => other.name);
      if (await this.#addSpellAsCastActivity(spell, otherSpellNames, otherLeveledSpellNames)) castsAdded += 1;
    }
    // a named carrier (Spell Scroll of Fireball) can still link a spell its DDB id missed
    if (castsAdded === this.#missingSpellCastIds.length && this.#addNamedCarrierSpell()) {
      const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
      for (const id of this.#missingSpellCastIds) delete activities[id];
      this.activities = this.activities.filter((parsed) => !this.#missingSpellCastIds.includes(parsed.data?._id ?? ""));
      castsAdded -= this.#missingSpellCastIds.length;
      this.#missingSpellCastIds = [];
    }

    // Per-spell charges live on the cast activities, so the item-level uses go. Only once a cast
    // exists, though: the same "can't be used again until the next dawn" wording marks a Pearl of
    // Power or Cape of the Mountebank as per-spell, and an item whose spells are not in the
    // compendium would otherwise keep an activity spending item uses that no longer exist.
    if (this.perSpell.isPerSpell && castsAdded > 0 && !this.#keepChargePool) {
      if ("uses" in this.data.system) {
        this.data.system.uses = {
          spent: null,
          recovery: [
          ],
          max: null,
        };
      }
      this.#movePerSpellUsesOffItem(itemPeriod);
    }

    // a linked spell (flagged removeSpell) leaves the character's spell list once the whole
    // inventory is parsed (removeLinkedItemSpells), so a second copy of the item still finds it

    // const spent = foundry.utils.getProperty(this.data, "system.uses.spent");
    // const activation = this.actionData.activation?.type ?? "";

    // if (activation === "" && spent === 0) {
    //   this.data.system.activation.type = "special";
    // }
  }

  async _addEffects() {
    if (this.data.name === "") this.data.name = "Unknown Object";
    // effects already on the document (item-spell riders, status effects) are not DDB
    // modifier effects, so an enricher clearing the auto effects keeps them
    const existingEffects = [...(this.data.effects ?? [])];
    this.data = Effects.EffectGenerator.generateEffects({
      ddb: this.ddbData,
      character: this.raw.character,
      ddbItem: this.ddbItem,
      document: this.data,
      isCompendiumItem: this.isMuncher,
      type: "item",
      description: this.data.system.description.chat !== ""
        ? this.data.system.description.chat
        : this.data.system.description.value,
    }) as I5eInventoryItem;
    if (this.enricher.clearAutoEffects) this.data.effects = existingEffects;
    this.data = await addRestrictionFlags(this.data, this.addAutomationEffects);

    const effects = await this.enricher.createEffects();
    this.data.effects ??= [];
    this.data.effects.push(...effects);
    this.#dropShadowedAutoStatus(effects);
    this.enricher.createDefaultEffects();
    Vestige.generateStageEnchantments(this, DDBItem);
    Effects.AutoEffects.markMagical(this.data);
    this.#linkAutoStatusToSaves();
    this._activityEffectLinking();
    this._activityBehaviorNaming();
    this._activityDisplayDefaults();
  }


  /** Build the actors an item's summon activity places, when its enricher provides them. */
  async _generateSummons() {
    if (!this.enricher.generateSummons || !this.enricher.summonsFunction) return;
    const summons = await this.enricher.summonsFunction({
      ddbParser: this,
      document: this.data,
      raw: this.ddbDefinition.description ?? "",
      text: this.data.system.description ?? { value: "", chat: "" },
    });
    await DDBSummonsManager.addGeneratedSummons(summons);
  }

  async build() {
    try {
      await this.#prepare();

      const source = DDBSources.parseSource(this.ddbDefinition);
      this.data.system.source = source;
      foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.sourceId", source.id);
      foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.sourceCategoryId", source.categoryId);
      this.data.system.source.rules = this.is2014 ? "2014" : "2024";
      this.data.system.weight = this.#getSingleItemWeight();

      if (this.ddbDefinition.magic) this.addMagical = true;

      this.#generateTypeSpecifics();

      this.#generateEquipped();
      this.#generateItemRarity();
      this.#generateQuantity();
      this.#generateMagicalBonus();
      this.#generateExtraProperties();

      if (this.overrides.ddbType) {
        foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.type", this.overrides.ddbType);
      }

      if (this.addMagical) {
        this.data.system.properties = utils.addToProperties(this.data.system.properties, "mgc");
      }

      this.ddbCharacter.updateItemId(this.data);

      const statusEffect = Effects.AutoEffects.getStatusEffect({ ddbDefinition: this.ddbDefinition, foundryItem: this.data });
      if (statusEffect && !this.enricher.clearAutoStatusEffect) {
        foundry.utils.setProperty(statusEffect, "flags.ddbimporter.autoStatusEffect", true);
        this.data.effects ??= [];
        this.data.effects.push(statusEffect);
      }

      if (this.enricher.clearAutoEffects) this.data.effects = [];

      this.#addDescriptionItemSpells();

      // before the activities: a summon activity resolves its profiles against the summons
      // compendium, so the actors have to be in it first
      await this._generateSummons();

      if (this.documentType !== "container") {
        // containers can't have activities.
        this.#generateMultiSaveActivities();
        this.#generateCheckActivities();
        // an item's primary activity is normally unnamed; on a multi-mode item it describes the
        // first section, so it takes that section's label to tell it from its siblings
        let primaryId: string | undefined;
        if (!this.enricher.stopDefaultActivity) {
          primaryId = await this._generateActivity(
            { name: this.#primaryActivityName },
            foundry.utils.mergeObject(foundry.utils.deepClone(this.activityOptions), this.#primaryActivityOptions),
          );
        }
        this.#addHealAdditionalActivities();
        if (this.enricher.addAutoAdditionalActivities) {
          await this._generateAdditionalActivities();
          this.#renameRestrictionActivities();
        }
        await this.enricher.addAdditionalActivities(this);
        this.#foldRestrictedSaveAttacks();
        this.#dropUnconditionalRestrictions();
        this.#addNaturalTwentyDamage(primaryId);
        this.#addUnclaimedSaveWeaponDamage(primaryId);
      }

      this.#generatePrice();

      if ("attuned" in this.data.system) {
        this.data.system.attuned = this.ddbItem.isAttuned;
      }
      this.#generateAttunement();

      // should be one of the last things to do
      await this.#generateDescription();
      DDBDataUtils.addCustomValues(this.ddbData, this.data);
      await this.#basicMagicItem();

      await this._addEffects();
      this.#foldSpellPotionDrink();
      this.#hideOptionalAttunementActivities();

      this.cleanup();
      await this.enricher.addDocumentAdvancements();
      // only a pool the override brings retargets the activities built without one; a pool the parse
      // added after the activities were built (a carrier's single stored spell) is not theirs to spend
      if (DDBItemActivity.hasUsesPool(this.data)) this._activitiesAwaitingUses.clear();
      await this.enricher.addDocumentOverride();

      this.data.system.identifier = utils.referenceNameString(`${this.originalName.toLowerCase()}`);
      this._finaliseActivityDescriptions();

      await this.enricher.cleanup();
      // after the enricher, which may delete the utility outright (Helm of Telepathy)
      DDBItem.freeDuplicateUseUtility(this.data);
      this.#dropUnspentTextUses();
      this.#flagMagicAppliedEffects();

    } catch (err) {
      logger.warn(
        `Unable to parse item: ${this.ddbDefinition.name}, ${this.ddbDefinition.type}/${this.ddbDefinition.filterType}. ${utils.errorMessage(err)}`,
        {
          this: this,
        },
      );
      if (err instanceof Error) logger.error(err.stack);
    } finally {
      // a parse that failed part way still ships its item, so no cast without a spell may be left on it
      try {
        this.#convertMissingSpellCasts();
      } catch (err) {
        logger.warn(`Unable to convert the unlinked casts of item: ${this.ddbDefinition.name}. ${utils.errorMessage(err)}`);
      }
      this.#removeDescriptionItemSpells();
    }

  }

  /**
   * An enricher's `itemUses` override lands after the activities are built, so an activity that
   * skipped its item-use target only for want of a pool (DDBItemActivity._generateConsumption) spends
   * nothing, though the item ends up with uses (the Lucky Foot's one reroll). Give it the target it
   * would have had with the pool in place, as DDBFeatureMixin._reconcileDeferredConsumption does.
   * The enricher factory calls it once the override's pool is set and before the override's func, so a
   * func clearing an activity's targets (the Wyrmreaver Gauntlets' Spectral Shove) keeps them clear. A
   * func that sets the pool itself can call it again: the set is kept until a pool is found.
   * An activity hint, or its build `data`, that replaces the activity's targets in any way takes it out
   * of the set; the document override's `ignoredConsumptionActivities` names do not, so an item uses
   * `noConsumeTargetActivities` to keep an activity free.
   */
  _reconcileDeferredItemConsumption(): void {
    if (this._activitiesAwaitingUses.size === 0) return;
    if (!DDBItemActivity.hasUsesPool(this.data) || !("activities" in this.data.system)) return;

    const type = this.usesOnActivity ? "activityUses" : "itemUses";
    for (const activityId of this._activitiesAwaitingUses) {
      const activity = this.data.system.activities[activityId] as I5eActivity | undefined;
      if (!activity) continue;
      const targets = activity.consumption?.targets ?? [];
      if (targets.length > 0) continue;
      foundry.utils.setProperty(activity, "consumption.targets", [{
        type,
        target: "",
        value: 1,
        scaling: { mode: "", formula: "" },
      }]);
      logger.debug(`Added deferred ${type} consumption to "${activity.name ?? activityId}" on ${this.name}`);
    }
    this._activitiesAwaitingUses.clear();
  }

  /**
   * On a weapon that requires attunement, an effect its attack applies is the item's magic, but the
   * attack stays usable unattuned (DDBItemActivity and the enricher factory leave it visible), so the
   * effect gets `flags.ddbimporter.requireMagic`, which the magicEffectGate hook reads to keep it off the
   * card while the item's magic is unavailable. Any other visible activity on such an item is one an
   * enricher kept usable before attunement (an attunement save, a curse), so an effect it also applies
   * stays on every card.
   */
  #flagMagicAppliedEffects(): void {
    if (this.data.type !== "weapon" || !this.requiresAttunement || !this.data.effects?.length) return;
    const activities = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
    const linkedIds = (activity: I5eActivity) => ((activity.effects ?? []) as { _id?: string }[])
      .map((effect) => effect._id)
      .filter((id): id is string => Boolean(id));
    const visible = activities.filter((activity) => !activity.visibility?.requireMagic && !activity.visibility?.requireAttunement);
    const attackEffects = new Set(visible.filter((activity) => activity.type === "attack").flatMap(linkedIds));
    const otherEffects = new Set(visible.filter((activity) => activity.type !== "attack").flatMap(linkedIds));
    for (const effect of this.data.effects) {
      if (effect.transfer || !effect._id || !attackEffects.has(effect._id) || otherEffects.has(effect._id)) continue;
      foundry.utils.setProperty(effect, "flags.ddbimporter.requireMagic", true);
    }
  }

  /**
   * A character import's pool read from the text (`_generateUses`) stays only when something on the
   * item spends it, or when the enricher's override sets the pool itself (the Pulverizing Staff of
   * Skulls keeps its dawn use while its activities spend their own); a cast that took the count as
   * its own leaves nothing for it to do.
   */
  #dropUnspentTextUses(): void {
    if (this.#textUsesMax === null || !("uses" in this.data.system)) return;
    if (String(this.data.system.uses?.max ?? "") !== this.#textUsesMax) return;
    if (this.enricher.override?.uses) return;
    const activities = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {});
    const spent = activities.some((activity) => (activity.consumption?.targets ?? [])
      .some((target) => target.type === "itemUses" && !target.target));
    if (!spent) this.data.system.uses = { spent: null, max: null, recovery: [] };
  }

  #getInfusionItemMap(): IDDBInfusionItem | undefined {
    if (!this.ddbData.infusions?.item) return undefined;
    return this.ddbData.infusions.item.find((mapping) =>
      mapping.itemId === this.ddbDefinition.id
      && mapping.inventoryMappingId === this.ddbItem.id
      && mapping.itemTypeId === this.ddbDefinition.entityTypeId,
    );
  }

  getInfusionDetail(definitionKey: string): IDDBInfusionDefinition | undefined {
    if (!this.ddbData.infusions?.infusions?.definitionData) return undefined;
    return this.ddbData.infusions.infusions.definitionData.find(
      (infusion) => infusion.definitionKey === definitionKey,
    );
  }

  #addExtraDDBFlags() {
    foundry.utils.setProperty(this.data, "flags.ddbimporter.id", this.ddbItem.id);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.entityTypeId", this.ddbItem.entityTypeId);

    if (this.ddbDefinition.avatarUrl) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.avatarUrl", this.ddbDefinition.avatarUrl.split("?")[0]);
    }
    if (this.ddbDefinition.largeAvatarUrl) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.largeAvatarUrl", this.ddbDefinition.largeAvatarUrl.split("?")[0]);
    }
    if (this.ddbDefinition.filterType) {
      const filter = DICTIONARY.items.find((i) => i.filterType === this.ddbDefinition.filterType);
      if (filter) foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.filterType", filter.filterType);
    }

    // container info
    if (this.ddbItem.containerEntityId) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.containerEntityId", this.ddbItem.containerEntityId);
    }
    if (this.ddbItem.containerEntityTypeId) {
      foundry.utils.setProperty(this.data, "flags.ddbimporter.containerEntityTypeId", this.ddbItem.containerEntityTypeId);
    }

    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.isConsumable", this.ddbDefinition.isConsumable);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.isContainer", this.ddbDefinition.isContainer);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.isCustomItem", this.ddbDefinition.isCustomItem);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.homebrew", this.ddbDefinition.isHomebrew);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.isMonkWeapon", this.ddbDefinition.isMonkWeapon);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.isPack", this.ddbDefinition.isPack);
    foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.levelInfusionGranted", this.ddbDefinition.levelInfusionGranted);
    foundry.utils.setProperty(this.data, "flags.infusions", { maps: [], applied: [], infused: false });

    this.infusionItemMap = this.#getInfusionItemMap();
    this.infusionDetail = this.infusionItemMap
      ? this.getInfusionDetail(this.infusionItemMap.definitionKey)
      : null;

    return this.data;
  }

  processInfusion() {
    if (this.infusionDetail) {
      logger.debug(`Infusion detected for ${this.name}`);

      // add infusion flags
      foundry.utils.setProperty(this.data, "flags.infusions.infused", true);

      // if item is loot, lets move it to equipment/trinket so effects will apply
      if (this.data.type === "loot") {
        const equipmentData = this.data as unknown as I5eEquipmentItem;
        equipmentData.type = "equipment";
        // legacy armor shape carries a type key the 5e types no longer model
        foundry.utils.setProperty(equipmentData, "system.armor", {
          type: "trinket",
          value: 10,
          dex: null,
        });
        // infusions will over ride the can equip status, so just check for equipped
        equipmentData.system.equipped = this.ddbItem.equipped;
      }

      // check to see if we need to fiddle attack modifiers on infused weapons
      // this still needs to be moved to an enchantment effect
      if (this.data.type === "weapon") {
        const intSwap = DDBModifiers.filterBaseModifiers(this.ddbData, "bonus", { subType: "magic-item-attack-with-intelligence" }).length > 0
            || DDBModifiers.filterBaseModifiers(this.ddbData, "replace-weapon-ability", { subType: "intelligence-score" }).length > 0;
        if (intSwap) {
          const characterAbilities = this.raw.character.flags?.ddbimporter?.dndbeyond?.effectAbilities;
          const mockAbility = foundry.utils.getProperty(this.data, "flags.ddbimporter.dndbeyond.ability") as T5eAbility;
          const intValue = characterAbilities?.int?.value;
          const mockValue = characterAbilities?.[mockAbility]?.value;
          if (intValue !== undefined && mockValue !== undefined && intValue > mockValue) {
            // TODO this has moved toactivities now
            // this.data.system.ability = "int";
          }
        }
      }
    } else if (this.infusionItemMap && !this.infusionDetail) {
      logger.warn(`${this.data.name} marked as infused but no infusion info found`);
    }
  }

  #enrichFlags() {
    const flags = this.data.flags.ddbimporter ?? { dndbeyond: {} };
    if (this.ddbDefinition?.entityTypeId) {
      flags.definitionEntityTypeId = this.ddbDefinition.entityTypeId;
    }
    if (this.ddbDefinition?.id) {
      flags.definitionId = this.ddbDefinition.id;
    }
    if (this.ddbItem.entityTypeId) {
      flags.entityTypeId = this.ddbItem.entityTypeId;
    }
    if (this.ddbItem.id) {
      flags.id = this.ddbItem.id;
    }
    if (this.ddbDefinition?.tags) {
      flags.dndbeyond!.tags = this.ddbDefinition.tags;
    }
    if (this.ddbDefinition?.sources) {
      flags.dndbeyond!.sources = this.ddbDefinition.sources;
    }
    if (this.ddbDefinition?.stackable) {
      flags.dndbeyond!.stackable = this.ddbDefinition.stackable;
    }
  }


  /** @override */
  /**
   * The damage the first labelled section names, when that section is the primary save. Its
   * siblings read their own sections; the primary would otherwise take every DDB damage modifier
   * on the item (Kobbold Flaymefrower's Dragon's Breath dealing Backfire's 4d6 as well).
   */
  get #sectionedPrimaryDamage(): I5eDamagePart[] | null {
    if (!this.#primaryIsFirstSection) return null;
    return DDBDescriptions.parseDamageParts(this.multiSaveSections[0].slice.section).parts;
  }

  override _getSaveActivity({ name = null, nameIdPostfix = null } = {}, options: IDDBItemActivityBuild = {}) {
    // the item's damage parts can come from DDB's damage modifiers as well as the text (Many
    // Hands, Nightmare Flask), so the primary save's own damage is chosen here; the multi-save
    // extras pass their own parts in `options`, which win
    const ownSaveDamage = this.#sectionedPrimaryDamage ?? this.#ownSaveDamage;
    const itemOptions: IDDBItemActivityBuild = foundry.utils.mergeObject({
      generateRange: !["weapon", "staff"].includes(this.parsingType ?? ""),
      includeBaseDamage: ["weapon", "staff"].includes(this.parsingType ?? ""),
      damageParts: ["weapon", "staff"].includes(this.parsingType ?? "")
        ? this.damageParts.slice(1)
        : ownSaveDamage,
      // an empty list would fall back to the whole item's damage
      ...(ownSaveDamage?.length === 0 ? { generateDamage: false } : {}),
    } as IDDBItemActivityBuild, options);

    return super._getSaveActivity({ name, nameIdPostfix }, itemOptions);
  }

  /** @override */
  override _getAttackActivity({ name = null, nameIdPostfix = null } = {}, options: IDDBItemActivityBuild = {}) {
    const itemOptions: IDDBItemActivityBuild = foundry.utils.mergeObject({
      generateRange: !["weapon", "staff"].includes(this.parsingType ?? ""),
      // force default to to generate consumption for attacks if it's a weapon. this might miss some special cases,
      // but mostly we don't want to consume a weapons charges for attacks
      generateConsumption: !["weapon", "staff"].includes(this.parsingType ?? ""),
      // don't add extra damages if it's a save (assume its save damage); on a weapon,
      // #addUnclaimedSaveWeaponDamage adds back the ones no other activity rolls
      generateDamage: !this.actionData.save,
      includeBaseDamage: ["weapon", "staff"].includes(this.parsingType ?? ""),
    } as IDDBItemActivityBuild, options);

    return super._getAttackActivity({ name, nameIdPostfix }, itemOptions);
  }

  /** @override */
  override _getUtilityActivity(
    { name = null, nameIdPostfix = null }: { name?: string | null; nameIdPostfix?: any } = {}, options: IDDBItemActivityBuild = {},
  ) {
    const itemOptions: IDDBItemActivityBuild = foundry.utils.mergeObject({
      generateRange: !["weapon", "staff"].includes(this.parsingType ?? ""),
      includeBaseDamage: ["weapon", "staff"].includes(this.parsingType ?? ""),
    } as IDDBItemActivityBuild, options);

    return super._getUtilityActivity({ name, nameIdPostfix }, itemOptions);
  }

  /** @override */
  override _getDamageActivity({ name = null, nameIdPostfix = null } = {}, options: IDDBItemActivityBuild = {}) {
    const itemOptions: IDDBItemActivityBuild = foundry.utils.mergeObject({
      generateRange: !["weapon", "staff"].includes(this.parsingType ?? ""),
      includeBaseDamage: ["weapon", "staff"].includes(this.parsingType ?? ""),
    } as IDDBItemActivityBuild, options);

    return super._getDamageActivity({ name, nameIdPostfix }, itemOptions);
  }

  /** "You must succeed on a DC 15 Wisdom saving throw": the wielder saves, not the target. */
  // "you" as the subject: "within 30 feet of you must make" and "each creature other than you
  // must make" are the enemy's save
  static WIELDER_SAVE = /(?<!\b(?:of|to|by|from|with|at|near|around|toward|towards|than|excluding|except|besides|but) )\b(?:you|(?:its|the|your) (?:wielder|bearer|owner|attuned creature)) (?:must |can |then |also )?(?:succeeds? on|makes?|attempts?|rolls?) (?:an?|the) (?:DC \d+ )?\w+(?: or \w+)? sav/i;

  /** Whether the item's save is one its wielder makes (a curse or a drawback), read from its sentence. */
  get #wielderMakesSave(): boolean {
    if (!this.actionData.save) return false;
    const scope = DDBDescriptions.saveScopes(this.ddbDefinition.description ?? "")
      .get(DDBDescriptions.saveKey(this.actionData.save));
    return scope ? DDBItem.WIELDER_SAVE.test(scope.sentence) : false;
  }

  /**
   * The save a weapon's hit can force, as its own activity. It deals the damage its own words name
   * (`saveRiderDamageParts`), never the weapon's: the item's damage parts start with the base die
   * and hold the on-hit extras, so Dagger of Venom's save rolled 1d4 + 2d10 and Giant Slayer's
   * prone save rolled 1d8 + 2d6. When the text cannot be read the on-hit extras stay, as before.
   */
  static #RIDER_CHARGE_COUNTS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };

  /** The charges a rider save's own paragraph spends: "expend 1 charge", "spend two charges". */
  static riderCharges(paragraph: string): number | null {
    const counted = (/\b(?:expend|spend|use|cost)(?:s|ing)?\s+(\d+|one|two|three|four|five)\s+(?:of (?:its|the [\w\s'’]+?'s) )?charges?\b/i).exec(paragraph);
    if (counted) return DDBItem.#RIDER_CHARGE_COUNTS[counted[1].toLowerCase()] ?? Number(counted[1]);
    return (/\b(?:expend|spend)(?:s|ing)?\b[^.]{0,30}\bcharges?\b/i).test(paragraph) ? 1 : null;
  }

  /** "Can't be used again until the next dawn" or "until you finish a long rest": a limit the parser reads onto the item's uses. */
  static RIDER_DAILY = /\buntil the next (?:dawn|dusk)\b|\bonce per (?:day|dawn|dusk)\b|\bonce each day\b|\buntil you finish a (?:short or )?long rest\b/i;

  /** A rider's own action cost, from its sentence or the ones before it in its paragraph. */
  static riderActivation(text: string): TActivationCost | null {
    if ((/\bbonus action\b/i).test(text)) return "bonus";
    // the wielder's reaction, not an ally's ("allowing it to immediately take a Reaction")
    if ((/\byou (?:can )?(?:use|take) (?:a|your) reaction\b|\bas a reaction\b/i).test(text)) return "reaction";
    if ((/\bmagic action\b|\bas an action\b|\buse an action\b|\btake an action\b/i).test(text)) return "action";
    return null;
  }

  static #RIDER_CONDITION_DURATIONS: [RegExp, Partial<I5eEffectData["duration"]> & { seconds?: number }][] = [
    [/\buntil the end of (?:its|their|the target's) next turn\b/i, { expiry: "targetEnd" }],
    [/\buntil the start of (?:its|their|the target's) next turn\b/i, { expiry: "targetStart" }],
    [/\buntil the end of your next turn\b/i, { expiry: "sourceEnd" }],
    [/\buntil the start of your next turn\b/i, { expiry: "sourceStart" }],
  ];

  /**
   * The conditions a rider save's failure imposes ("or have the Prone condition", "is knocked
   * prone", "is Stunned until the end of its next turn"), with the duration its words give.
   */
  static riderConditions(failure: string): { statuses: string[]; seconds: number | null; expiry: string | null } | null {
    const ids = Object.keys(CONFIG.DND5E.conditionTypes ?? {}).filter((id) => !["exhaustion", "concentrating"].includes(id));
    if (ids.length === 0) return null;
    const regex = new RegExp(`\\b(?:the|be|is|are|becomes?|falls?|knocked|knocks? it|has|have|gains?|and|or)\\s+(?:the\\s+)?(?:knocked\\s+)?(${ids.join("|")})\\b`, "gi");
    const statuses = [...new Set([...failure.matchAll(regex)].map((match) => match[1].toLowerCase()))];
    if (statuses.length === 0) return null;
    const timed = (/\bfor (\d+|one|an?) (round|minute|hour)s?\b/i).exec(failure);
    const amount = timed ? (Number(timed[1]) || 1) : null;
    const seconds = timed && amount ? amount * ({ round: 6, minute: 60, hour: 3600 } as Record<string, number>)[timed[2].toLowerCase()] : null;
    const expiry = DDBItem.#RIDER_CONDITION_DURATIONS.find(([pattern]) => pattern.test(failure))?.[1].expiry ?? null;
    return { statuses, seconds, expiry: expiry ?? null };
  }

  /**
   * The rider's status effect when the item carries none for it: the text-driven auto status
   * effect only reads "DC 15 X saving throw or have the Y condition", so prose DCs and "is knocked
   * prone" wordings arrive without one. It links to the rider by name.
   */
  #addRiderConditionEffect(failure: string) {
    // an enricher's own effect hints are added after the activities and would duplicate these, and
    // one clearing the auto effects (or just the auto status effects) owns them even at a stage
    // where it builds none
    if ((this.enricher.effects ?? []).length > 0) return;
    if (this.enricher.clearAutoEffects || this.enricher.clearAutoStatusEffect) return;
    const conditions = DDBItem.riderConditions(failure);
    if (!conditions) return;
    const present = new Set((this.data.effects ?? []).flatMap((effect) => [...(effect.statuses ?? [])]));
    const statuses = conditions.statuses.filter((status) => !present.has(status));
    if (statuses.length === 0) return;
    const label = statuses.map((status) => utils.capitalize(status)).join(", ");
    const effect = Effects.AutoEffects.BaseEffect(this.data, `Status: ${label}`, {
      transfer: false,
      durationSeconds: conditions.expiry ? null : conditions.seconds ?? undefined,
      description: `Apply status ${label}`,
    });
    Effects.ChangeHelper.addStatuses(effect, statuses);
    effect.img = CONFIG.DND5E.conditionTypes[statuses[0]]?.img ?? effect.img;
    if (conditions.expiry) foundry.utils.setProperty(effect, "duration.expiry", conditions.expiry);
    foundry.utils.setProperty(effect, "flags.ddbimporter.activityMatch", "Save");
    this.data.effects ??= [];
    this.data.effects.push(effect);
  }

  #addSaveAdditionalActivity(includeBase = false) {
    const description = this.ddbDefinition.description ?? "";
    const outcome = this.actionData.save ? DDBDescriptions.saveRiderOutcome(description, this.actionData.save) : null;
    const ownDamage = this.actionData.save ? DDBDescriptions.saveRiderDamageParts(description, this.actionData.save) : null;
    const damageParts = ownDamage ?? (includeBase ? this.damageParts : this.damageParts.slice(1));
    const options: IDDBActivityBuild = {
      generateDamage: damageParts.length > 0,
      damageParts,
      includeBaseDamage: false,
    };
    if (outcome) {
      // a condition-only save still records its onSave, rather than dnd5e's "half" default
      options.generateDamage = true;
      options.onSave = outcome.half ? "half" : "none";
      // a rider spends charges only when its own paragraph says so; the item's charges usually
      // belong to another property (a spell cast, a different power)
      const charges = DDBItem.riderCharges(outcome.paragraph);
      const daily = !charges && DDBItem.RIDER_DAILY.test(outcome.paragraph)
        && "uses" in this.data.system && Boolean(this.data.system.uses?.max);
      options.consumptionTargetOverrides = charges || daily
        ? [{ type: "itemUses", target: "", value: String(charges ?? 1), scaling: { mode: "", formula: "" } }]
        : [];
      // a save that follows a hit keeps the weapon's trigger: an action named before it is a
      // preparation step ("use an action to coat the blade ... the next time you hit")
      // A Reaction it names is its own, even after being hit ("take a Reaction immediately after being
      // hit by an attack roll", Dazzling Weapon)
      const trigger = `${outcome.lead} ${outcome.sentence}`;
      const ownReaction = (/\byou (?:can )?(?:use|take) (?:a|your) reaction\b|\bas a reaction\b/i).test(trigger);
      const activation = ownReaction ? "reaction" : (/\bhits?\b/i).test(trigger) ? null : DDBItem.riderActivation(trigger);
      if (activation) options.activationOverride = { type: activation, value: 1, condition: "" };
      const target = DDBActivityFactoryMixin.flatSaveTarget(
        { sentence: outcome.sentence, lead: outcome.lead ? outcome.lead.split(/(?<=\.)\s+/) : [] },
        (text) => this.#flatSaveTargetFor(text),
      );
      if (target?.template?.type) options.targetOverride = { ...target, override: true };
      this.#addRiderConditionEffect(outcome.failure);
    }
    this.additionalActivities.push({
      name: "Save",
      type: "save",
      options,
    });
  }

  #addHealAdditionalActivities() {
    this.healingParts.forEach((part, i) => {
      if (i !== 0) {
        this.additionalActivities.push({
          name: "Healing",
          type: "heal",
          options: {
            generateDamage: false,
            includeBaseDamage: false,
            generateHealing: true,
            healingPart: part,
          },
        });
      }
    });
  }

  /** @override */

  override _getActivitiesType() {
    // console.warn(`Determining activity type for ${this.name}`, {
    //   actionData: this.actionData,
    //   damageParts: this.damageParts,
    //   healingParts: this.healingParts,
    //   parsingType: this.parsingType,
    //   systemType: this.systemType,
    //   data: this.data,
    //   this: this,
    // });
    if (this.documentType === "container") return null;
    if (this.parsingType === "tool") return "check";
    // lets see if we have a save stat for things like Dragon born Breath Weapon
    // a healing-only item (Potion of Healing, Periapt of Health) leads with its first healing
    // part; #addHealAdditionalActivities only builds the extras, so returning null here would
    // leave the item with no heal at all
    if (this.healingParts.length > 0) {
      if (!this.actionData.save && !["weapon", "staff"].includes(this.parsingType ?? "") && this.damageParts.length === 0) {
        return "heal";
      }
    }
    if (["weapon", "staff"].includes(this.parsingType ?? "")) {
      // some attacks will have a save and attack
      if (this.actionData.save) {
        // on a multi-mode weapon every save already has its own named activity
        // any save the weapon forces becomes a rider, with or without extra damage (Nine Lives
        // Stealer's save-or-die has none); a save the wielder makes is a curse, not a rider. An
        // enricher that builds its own activities keeps the rider only as before (extra damage
        // parts), so its saves are not doubled and its activity ids do not shift.
        const enricherAuthors = (this.enricher.additionalActivities ?? []).length > 0 && !this.enricher.keepParsedActivities;
        if (this.multiSaveSections.length === 0 && !this.#wielderMakesSave
          && (!enricherAuthors || this.damageParts.length > 1)) {
          this.#addSaveAdditionalActivity(false);
        }
      }
      return "attack";
    }
    if (this.actionData.save) return "save";
    if (this.actionData.isFlat) return "attack";
    if (this.damageParts.length > 0) return "damage";
    if (this.actionData.activation?.type === "special"
      && (!("uses" in this.data.system) || this.data.system.uses?.max === "")
    ) {
      return null;
    }
    if (this.actionData.activation?.type
      && !["wand", "scroll"].includes(this.systemType.value ?? "")
      && this.parsingType !== "armor"
    ) return "utility";
    if (this.parsingType === "armor" && this.actionData.activation?.type && this.actionData.activation.type !== "none") return "utility";
    if (this.parsingType === "consumable" && !["wand", "scroll"].includes(this.systemType.value ?? "")) return "utility";
    if ((this.data.effects?.length ?? 0) > 0) return "utility";
    if (["cone", "radius", "sphere", "cylinder", "line", "cube"].includes(this.actionData.target?.template?.type ?? "")) return "utility";
    return null;
  }

}
