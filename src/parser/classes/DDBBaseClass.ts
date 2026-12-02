import {
  logger,
  utils,
  CompendiumHelper,
  DDBCompendiumFolders,
  DDBItemImporter,
  DDBSources,
} from "../../lib/_module";
import { getSpellCastingAbility } from "../spells/ability";
import AdvancementHelper from "../advancements/AdvancementHelper";
import FeatureAdvancements from "../advancements/FeatureAdvancements";
import { SETTINGS, DICTIONARY } from "../../config/_module";
import { DDBDataUtils, DDBModifiers, DDBTemplateStrings } from "../lib/_module";
import DDBFeatureMixin from "../features/DDBFeatureMixin";


type TBaseClassCompendiumTypes = "class" | "subclasses" | "features" | "feats";

interface IIndexFilter {
  fields: string[];
}

type TAdvancementMatchEntry = Record<TBaseClassCompendiumTypes, Record<string, Record<string, string>>>;


/** Whether an index entry's ddbimporter flags hold all the given values. */
function indexFlagsMatch(entry: TIndexEntry, flags: Record<string, string | number | boolean>): boolean {
  return Object.entries(flags).every(([key, value]) => {
    const flagValue = foundry.utils.getProperty(entry, `flags.ddbimporter.${key}`);
    // earlier 7.x releases wrote choice option ids to compendium documents as strings
    return flagValue === value || (typeof value === "number" && flagValue === String(value));
  });
}

export default abstract class DDBBaseClass {

  // assigned by the subclass _generateDataStub() implementation, invoked from the constructor
  data!: T5eClassTypes;
  addToCompendium: boolean | null = null;
  compendiumImportTypes = ["classes", "subclasses"];
  updateCompendiumItems: boolean | null = null;
  collectOnly = false;
  pendingClassDocument: IDBClassPendingClassDocument | null = null;
  rules = "2014";
  name: string;
  className: string;
  isMuncher = false;
  isSubClass = false;
  choiceMap = new Map();
  featureAdvancementUuids = new Set();
  spellLinks: IDDBSpellLink[] = [];
  configChoices: Record<string, TI5eAdvItemChoiceConfigChoices> = {};
  featureAdvancements: I5eAdvancement[] = [];
  /**
   * Advancements built from a class feature that live on that feature's own item rather than on
   * the class, as the dnd5e system content places them (Weapon Mastery, Fighting Style, Expertise,
   * subclass spell tables). Keyed by the DDB id of the owning feature.
   */
  ownedFeatureAdvancements = new Map<number, IDDBClassOwnedFeatureAdvancements>();

  _indexFilter: Record<TBaseClassCompendiumTypes, IIndexFilter> = {
    features: {
      fields: [
        "name",
        "flags.ddbimporter.id",
        // the option an action feature belongs to (Metamagic), which choice pools match on
        "flags.ddbimporter.componentId",
        "flags.ddbimporter.classId",
        "flags.ddbimporter.class",
        "flags.ddbimporter.subClass",
        "flags.ddbimporter.subClassId",
        "flags.ddbimporter.originalName",
        "flags.ddbimporter.featureMeta",
        "flags.ddbimporter.dndbeyond.choice.optionId",
        "flags.ddbimporter.isChoice",
        "flags.ddbimporter.is2014",
        "flags.ddbimporter.is2024",
      ],
    },
    feats: {
      fields: [
        "name",
        "flags.ddbimporter.id",
        // "flags.ddbimporter",
        "flags.ddbimporter.is2014",
        "flags.ddbimporter.is2024",
        "flags.ddbimporter.featureMeta",
        "flags.ddbimporter.subType",
        "system.type.subtype",
      ],
    },
    class: {
      fields: ["name"],
    },
    subclasses: {
      fields: ["name"],
    },
  };

  _advancementMatches: TAdvancementMatchEntry = {
    features: {},
    feats: {},
    class: {},
    subclasses: {},
  };

  _compendiums = {
    features: CompendiumHelper.getCompendiumType("classfeatures", false),
    feats: CompendiumHelper.getCompendiumType("feats", false),
    class: CompendiumHelper.getCompendiumType("class", false),
    subclasses: CompendiumHelper.getCompendiumType("subclasses", false),
  };

  static SPECIAL_ADVANCEMENTS: TDDBClassSpecialAdvancements = {};

  static NO_ADVANCEMENT_2014 = [
    "rage",
  ];

  static NO_ADVANCEMENT_2024: string[] = [];

  /** Feature-held scales (featureScaleValues) the class fixes build by hand instead of from DDB's level scales. */
  static HAND_BUILT_FEATURE_SCALES = [
    "Brutal Strike",
    "Land's Aid",
  ];

  static NOT_ADVANCEMENT_FOR_FEATURE = [
    "Bardic Inspiration",
    // DDB's Quickened Healing scale copies the Martial Arts die; its links go to @scale.monk.die
    "Quickened Healing",
  ];

  static FORCE_ADVANCEMENT_REPLACE = [
    "Metamagic Options",
    // the 2014 feature holds its own choices (the 2024 Metamagic has none)
    "Metamagic",
  ];

  static DISCARD_FEATURE_AFTER_CHOICES = DICTIONARY.parsing.choiceFeatures.DISCARD_FEATURE_AFTER_CHOICES;

  static PROFICIENCY_FEATURES = [
    "Core Barbarian Traits",
    "Core Bard Traits",
    "Core Cleric Traits",
    "Core Druid Traits",
    "Core Fighter Traits",
    "Core Artificer Traits",
    "Core Monk Traits",
    "Core Paladin Traits",
    "Core Ranger Traits",
    "Core Rogue Traits",
    "Core Sorcerer Traits",
    "Core Warlock Traits",
    "Core Wizard Traits",
    "Proficiencies",
    "Primal Knowledge",
    "Master of Intrigue",
    "Implement of Peace",
    "Implements of Mercy",
    "Bonus Proficiencies",
    "Otherworldly Glamour",
    "Survivalist",
    "Training in War and Song",
    "Blessings of Knowledge",
    "Elegant Courtier", // this is a you get a thing or otherwise choose from two others
    "Blessings of Knowledge",
    "Knightly Envoy",
    "Unfettered Mind",
    "Training In War and Song",
    "Core Gunslinger Traits",
    "Core Kindred Traits",
    "Core Monster Hunter Traits",
    "Core Pugilist Traits",
    "Core Illrigger Traits",
    "Core Magus Traits",
    "Core Blood Hunter Traits",
    "Slippery Mind",
    "Disciplined Survivor",
    "Diamond Soul",
    "Filth and Fortitude",
    "True Grit",
    "Raven's Spirit",
    "Well-Rounded",
    "Keeper of History",
    "Student of Arcana",
    "Arcane Initiate",
    "Community Almanac",
    "Acolyte of Nature",
    "Cover of Night",
    "Blighted Shape",
    "Arcane Archer Lore",
    "Melder of Flesh and Bone",
    "One of the People",
    "Skilled Guardian",
    "Royal Envoy",
    "Eagle Eye",
    "Poker Face",
    "Operative Training",
    "Asmodeus's Blessing",
    "Sutekh's Blessing",
    "Tall Tales",
    "Wise Words",
    "Acolyte of the Occult",
    "Sneaky and Crafty",
    "Bad Attitude",
    "Research Skills",
    "Whispers of Knowledge",
    "Tools of the Trade",
    "Medic",
    "Occult Expertise",
    "Nimble Trickery",
    "Enchanting Conversationalist",
    "Anatomical Expert",
    "Potion Craft",
    "Whispers of the Dead",
    "Genie's Splendor",
    "Primal Lore",
    "Student of War",
    "Iron Mind",
    // Magus (Mage Hand Press) subclass skill grants
    "Mystic Insights",
    "Hand and Foot Training",
    "Starlit Sight",
    "Agrestal Spirit",
  ];

  static EXPERTISE_FEATURES = [
    "Expertise",
    "Canny",
    "Deft Explorer",
    "Survivalist",
    "Blessings of Knowledge",
    "Scholar",
    "Muscle Mass",
    // "Tool Expertise", // revisit,this doesn't work the same way
    "9: Expertise",
    "6: Expertise",
    "Keeper of History",
    "Skilled Guardian",
    "Royal Envoy",
    "Medic",
    "Heartbeat of the Land",
    "Student of Alchemy",
    "Tools of the Trade",
    "Trapper's Tools",
    "Impressionist",
    "Visionary",
    "Bonus Proficiencies",
  ];

  static PROFICIENCY_OR_EXPERTISE_FEATURES = [
    "Mystical Erudition",
    "Mystical Erudition (Additional)",
  ];

  static LANGUAGE_FEATURES = [
    "Proficiencies",
    "Primal Knowledge",
    "Master of Intrigue",
    "Thieves' Cant",
    "Druidic",
    "Giant's Power",
    "Blessings of Knowledge",
    "Mystical Erudition",
    "Draconic Disciple",
    "Tongue of Dragons",
    "Wind Speaker",
    "Favored Enemy",
    "Deft Explorer",
    "Canny",
    "Draconic Gift",
    "Speech of the Woods",
    "Knightly Envoy",
    "Unfettered Mind",
    "Demontongue",
    "Mask of Civility",
    "Well-Rounded",
    "Primal Lore",
    "Bonus Proficiencies",
    "Draconic Lore",
    "Forked Tongue",
    "9: Forked Tongue",
    "Moloch's Blessing",
    "Mystical Erudition (Additional)",
    "Forbidden Knowledge",
    "Dragon Ancestor",
  ];

  // you gain proficiency in one of the following skills of your choice: Animal Handling, History, Insight, Performance, or Persuasion. Alternatively, you learn one language of your choice.
  static LANGUAGE_OR_SKILL_FEATURE = [
    "Bonus Proficiency",
  ];

  static TOOL_FEATURES = [
    "Core Barbarian Traits",
    "Core Bard Traits",
    "Core Cleric Traits",
    "Core Druid Traits",
    "Core Fighter Traits",
    "Core Artificer Traits",
    "Core Monk Traits",
    "Core Paladin Traits",
    "Core Ranger Traits",
    "Core Rogue Traits",
    "Core Sorcerer Traits",
    "Core Warlock Traits",
    "Core Wizard Traits",
    "Proficiencies",
    "Tool Proficiency",
    "Tools Proficiency",
    "Tools of the Trade",
    "Student of War",
    "Gunsmith",
    "Implements of Mercy",
    "Master of Intrigue",
    "Blessings of Knowledge",
    "Reanimator's Skillset",
    "Channeler",
    "Core Gunslinger Traits",
    "Core Kindred Traits",
    "Core Monster Hunter Traits",
    "Core Pugilist Traits",
    "Core Illrigger Traits",
    "Core Magus Traits",
    "Core Blood Hunter Traits",
    "Alchemical Experiments",
    "Mask of Civility",
    "Well-Rounded",
    "Culinary Exploration",
    "Malleable Visage",
    "Thespian",
    "Primal Lore",
    "Blessing of the Hearth",
    "Community Almanac",
    "Melder of Flesh and Bone",
    "Student of Alchemy",
    "Poker Face",
    "Operative Training",
    "Path of the Kensei",
    "An Artist's Soul",
    "Alchemical Gastronomy",
    "Sneaky and Crafty",
    "Oath Tools",
    "Genie's Splendor",
    "Herbal Lore",
    "Whispers of Knowledge",
    "Trapper's Tools",
    "Assassin's Tools",
    "Impressionist",
    "Get Jinxed",
    "Unhinged Asservations",
    "Arcane Artisan",
    "Alchemical Knowledge",
    "Potion Craft",
    "Biomancy Savant",
    "Whispers of the Dead",
    "Skilled Guardian",
  ];

  static ARMOR_FEATURES = [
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
    "Proficiencies",
    "Tools of the Trade",
    "Training in War and Song",
    "Bonus Proficiency",
    "Bonus Proficiencies",
    "Core Artificer Traits",
    "Core Gunslinger Traits",
    "Core Kindred Traits",
    "Core Monster Hunter Traits",
    "Core Pugilist Traits",
    "Core Illrigger Traits",
    "Core Magus Traits",
    "Core Blood Hunter Traits",
    "Battle Ready",
    "Martial Training",
    "Sanctified Champion",
    "Hex Warrior",
    "Symbiotic Reinforcement",
    "Martial Sorcery",
    "Equipped for Battle",
    "Dispater's Blessing",
  ];

  static WEAPON_FEATURES = [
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
    "Proficiencies",
    "Firearm Proficiency",
    "Training in War and Song",
    "Bonus Proficiency",
    "Bonus Proficiencies",
    "Training In War and Song",
    "Core Artificer Traits",
    "Core Gunslinger Traits",
    "Core Kindred Traits",
    "Core Monster Hunter Traits",
    "Core Pugilist Traits",
    "Core Illrigger Traits",
    "Core Magus Traits",
    "Core Blood Hunter Traits",
    "Battle Ready",
    "Martial Training",
    "Sanctified Champion",
    "Hex Warrior",
    "Martial Sorcery",
    "Brutal Brawler",
    "Ranged Specialist",
    "Kensei Weapon",
    "Herding Sheep",
    "Hand and Foot Training",
  ];

  static WEAPON_MASTERY_FEATURES = [
    "Barbarian Weapon Masteries",
    "Bard Weapon Masteries",
    "Cleric Weapon Masteries",
    "Druid Weapon Masteries",
    "Fighter Weapon Masteries",
    "Monk Weapon Masteries",
    "Paladin Weapon Masteries",
    "Ranger Weapon Masteries",
    "Rogue Weapon Masteries",
    "Sorcerer Weapon Masteries",
    "Warlock Weapon Masteries",
    "Wizard Weapon Masteries",
    "Weapon Mastery",
    "Weapon Masteries",
  ];

  static CONDITION_FEATURES = [
    "Inured to Undeath",
    "Elemental Gift",
    "Thought Shield",
    "Necrotic Husk",
    "Radiant Soul",
    "Oceanic Soul",
    "Fathomless Soul",
    "Psychic Defenses",
    "Heart of the Storm",
    "Wind Soul",
    "Beguiling Defenses",
    "Emissary of Redemption",
    "Aura of Warding",
    "Supernatural Resistance",
    "Guarded Mind",
    "Soul of the Forge",
    "Avatar of Battle",
    "Saint of Forge and Fire",
    "Divine Health",
    "Purity of Body",
    "Storm Soul",
    // "Desert",
    // "Sea",
    // "Tundra"
    "Chemical Mastery",
    "Poison Resilience",
    "Poison Immunity",
    "Constructed Resilience",
    "Natural Resilience",
    "Mechanical Nature",
    "Acid Resistance",
    "Necrotic Resistance",
    "Mountain Born",
    "Fire Resistance",
    "Psychic Resilience",
    "Gnomish Magic Resistance",
    "Dwarven Resilience",
    "Lightning Resistance",
    "Celestial Resistance",
    "Draconic Resistance",
    "Hellish Resistance",
    "Magic Resistance",
    "Permafrost",
    "Infernal Warrior",
    "Galvanic Heart",
    "Strange Metabolism",
    "Otherworldly Calm",
    "Strong Stomach",
    "Blood Lust",
    "Fungal Body",
    "Full of Stars",
    "Incarnation of Corruption",
    "Swarmsense",
    "Nature's Ward",
    "Blood Hound Anatomy",
    "Toxin Transmutation",
    "Kindred Biology",
    "Gift of Pestilence",
    "Poison Control",
    "Grave Bond",
    "Ancient Might",
    "Windswept",
    "Depraved Mind",
    "Filth and Fortitude",
    "Frigid Explorer",
    "Bear Witness",
    "Scarlet Vigor",
    "Cold-Hearted",
    "Frozen Soul",
    "Deathly Pallor",
    "Extradimensional Mastery",
    "Seeing Unseen Threads",
    "Dark Inoculation",
    "Eternal Night",
    "Necromancy Spellbook",
    "Breathe It In",
    "Second Skin",
    "Intransigent",
  ];

  // don't generate feature advancements for these features
  static EXCLUDED_FEATURE_ADVANCEMENTS = [
    "4: Ability Score Improvement",
    "6: Ability Score Improvement",
    "8: Ability Score Improvement",
    "12: Ability Score Improvement",
    "14: Ability Score Improvement",
    "16: Ability Score Improvement",
    "Ability Score Improvement",
    "Expertise",
    "9: Expertise",
    "6: Expertise",
    "Bonus Proficiencies",
    "Bonus Proficiency",
    "Tool Proficiency",
    "Weapon Mastery",

    "Speed",
    "Size",
    "Feat",
    "Languages",
    "Hit Points",
    "Proficiencies",
    "Fighting Style feat",

    // tashas
    "Martial Versatility",
  ];

  /**
   * Features in EXCLUDED_FEATURE_ADVANCEMENTS that are still granted as items, because the item
   * carries the feature's own advancements (Weapon Mastery's mastery picks, Expertise's skills).
   * They stay excluded from choice advancement generation.
   */
  static GRANTED_FEATURE_ITEMS = [
    "Expertise",
    "Bonus Proficiencies",
    "Bonus Proficiency",
    "Tool Proficiency",
    "Weapon Mastery",
  ];

  static EXCLUDED_FEATURE_ADVANCEMENTS_2014 = [
    "Primal Knowledge",
  ];

  ddbData: IDDBData;
  ddbClass: IDDBClass;
  ddbClassDefinition: IDDBClassDefinition;
  ddbParentClassDefinition: IDDBClassDefinition;
  // is2014/is2024/legacy are assigned in _processSources(), called from the constructor
  is2014!: boolean;
  is2024!: boolean;
  legacy!: boolean;
  // assigned in _generateSource() before its only read
  parentIs2014!: boolean;
  classFeatureIds: number[];
  // fields marked with ! below are populated by _fleshOutCommonDataStub(), which the
  // generateFromCharacter() flows always call before any advancement generation reads them
  classFeatures!: IDDBClassDefinitionFeature[];
  _proficiencyFeatureIds!: number[];
  _expertiseFeatureIds!: number[];
  _languageFeatureIds!: number[];
  _toolFeatureIds!: number[];
  _armorFeatureIds!: number[];
  _weaponFeatureIds!: number[];
  _weaponMasteryFeatureIds!: number[];
  _languageOrSkillFeatureIds!: number[];
  _conditionFeatureIds!: number[];
  _proficiencyFeatures!: IDDBClassDefinitionFeature[];
  _expertiseFeatures!: IDDBClassDefinitionFeature[];
  _languageFeatures!: IDDBClassDefinitionFeature[];
  _toolFeatures!: IDDBClassDefinitionFeature[];
  _armorFeatures!: IDDBClassDefinitionFeature[];
  _weaponFeatures!: IDDBClassDefinitionFeature[];
  _weaponMasteryFeatures!: IDDBClassDefinitionFeature[];
  _languageOrSkillFeatures!: IDDBClassDefinitionFeature[];
  _conditionFeatures!: IDDBClassDefinitionFeature[];
  subClassFeatureIds: number[];
  advancementHelper: AdvancementHelper;
  isStartingClass: boolean;
  _excludedFeatureIds!: number[];
  NOT_ADVANCEMENT_FOR_FEATURE: string[];
  NO_ADVANCEMENT_2014: string[];
  NO_ADVANCEMENT_2024: string[];
  SPECIAL_ADVANCEMENTS: TDDBClassSpecialAdvancements;
  // only DDBSubClass assigns and reads these; empty lists are the correct default elsewhere
  FORCE_SPELL_LIST_ADVANCEMENTS: string[] = [];
  NOT_SPELL_LIST_ADVANCEMENTS: string[] = [];
  dictionary: IDDBClassSkillDictionary;

  _generateSource() {
    const classSource = DDBSources.parseSource(this.ddbClassDefinition);
    this.data.system.source = classSource;
    this.parentIs2014 = DDBSources.homebrewIs2014(this.ddbParentClassDefinition)
      ?? (this.ddbParentClassDefinition.sources ?? []).every((s) => DDBSources.is2014Source(s));
    this.data.system.source.rules = this.parentIs2014 ? "2014" : "2024";
  }

  _fleshOutCommonDataStub() {
    // this.data.system.identifier = utils.referenceNameString(`${this.name.toLowerCase()}${this.is2014 ? " - legacy" : ""}`);
    this.data.system.identifier = this.isSubClass
      ? DDBDataUtils.subclassIdentifierName(this.name, { className: this.className })
      : DDBDataUtils.classIdentifierName(this.name);
    this._determineClassFeatures();

    this._proficiencyFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.PROFICIENCY_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._proficiencyFeatures = this.classFeatures
      .filter((feature) => this._proficiencyFeatureIds.includes(feature.id));

    this._expertiseFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.EXPERTISE_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._expertiseFeatures = this.classFeatures
      .filter((feature) => this._expertiseFeatureIds.includes(feature.id));

    this._languageFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.LANGUAGE_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._languageFeatures = this.classFeatures
      .filter((feature) => this._languageFeatureIds.includes(feature.id));

    this._toolFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.TOOL_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._toolFeatures = this.classFeatures
      .filter((feature) => this._toolFeatureIds.includes(feature.id));

    this._armorFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.ARMOR_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._armorFeatures = this.classFeatures
      .filter((feature) => DDBBaseClass.ARMOR_FEATURES.includes(utils.nameString(feature.name)));

    this._weaponFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.WEAPON_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._weaponFeatures = this.classFeatures
      .filter((feature) => DDBBaseClass.WEAPON_FEATURES.includes(utils.nameString(feature.name)));

    this._weaponMasteryFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.WEAPON_MASTERY_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._weaponMasteryFeatures = this.classFeatures
      .filter((feature) => DDBBaseClass.WEAPON_MASTERY_FEATURES.includes(utils.nameString(feature.name)));

    this._languageOrSkillFeatureIds = this.classFeatures.concat(this._languageFeatures)
      .filter((feature) => DDBBaseClass.LANGUAGE_OR_SKILL_FEATURE.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._languageOrSkillFeatures = this.classFeatures
      .filter((feature) => DDBBaseClass.LANGUAGE_OR_SKILL_FEATURE.includes(utils.nameString(feature.name)));

    this._conditionFeatureIds = this.classFeatures
      .filter((feature) => DDBBaseClass.CONDITION_FEATURES.includes(utils.nameString(feature.name)))
      .map((feature) => feature.id);
    this._conditionFeatures = this.classFeatures
      .filter((feature) => DDBBaseClass.CONDITION_FEATURES.includes(utils.nameString(feature.name)));

    this._generateSource();
  }

  abstract _generateDataStub(): void;

  /**
   * The DDB spell tables that belong to this item. DDB keeps a third caster's tables (Eldritch
   * Knight, Arcane Trickster) on its base class, which cannot cast spells itself, so a non-casting
   * class has none here; the official dnd5e content puts those scales on the subclass.
   */
  get spellRules(): IDDBSpellRules | null {
    if (!this.ddbClassDefinition.canCastSpells) return null;
    return this.ddbClassDefinition.spellRules ?? null;
  }

  /** See DDBDataUtils.knownColumnIsPrepared. */
  get knownColumnIsPrepared(): boolean {
    return DDBDataUtils.knownColumnIsPrepared(this.spellRules, this.is2014);
  }

  /** The per-level prepared spell maximums, indexed by class level, or [] when DDB has none. */
  get preparedSpellMaxes(): number[] {
    const spellRules = this.spellRules;
    if (this.knownColumnIsPrepared) return spellRules?.levelSpellKnownMaxes ?? [];
    const prepared = spellRules?.levelPreparedSpellMaxes ?? [];
    return prepared.filter((a) => a).length > 1 ? prepared : [];
  }

  _generateSpellCastingProgression() {
    const progressionName = DDBDataUtils.baseClassName(this.className);
    const spellProgression = DICTIONARY.spell.progression.find((cls) => cls.name === this.className)
      ?? DICTIONARY.spell.progression.find((cls) => cls.name === progressionName);
    if (this.isSubClass && ["full", "pact", "half"].includes(spellProgression?.value ?? "")) {
      return;
    }
    if (this.ddbClassDefinition.canCastSpells) {
      const spellCastingAbility = getSpellCastingAbility(this.ddbClass, this.isSubClass, this.isSubClass);
      if (spellProgression) {
        this.data.system.spellcasting = {
          progression: spellProgression.value,
          ability: spellCastingAbility as T5eAbility,
        };
        let formula = "";
        const classIdentifier = DDBDataUtils.classIdentifierName(this.className);
        if (this.preparedSpellMaxes.filter((a) => a).length > 1) {
          formula = `@scale.${this.data.system.identifier}.max-prepared`;
        } else if (this.ddbClassDefinition.spellPrepareType === 1) {
          formula = `max(@abilities.${spellCastingAbility}.mod + @classes.${classIdentifier}.levels, 1)`;
        } else if (this.ddbClassDefinition.spellPrepareType === 2) {
          // half casters that prepare (2014 Paladin and Artificer): modifier + half the class level
          formula = `max(@abilities.${spellCastingAbility}.mod + floor(@classes.${classIdentifier}.levels / 2), 1)`;
        }
        this.data.system.spellcasting.preparation = {
          formula,
        };
      }
      const spellSlotDivisor = this.spellRules?.multiClassSpellSlotDivisor || undefined;
      const ddbFlags = (this.data.flags.ddbimporter ??= {});
      ddbFlags.spellSlotDivisor = spellSlotDivisor;
      ddbFlags.spellCastingAbility = spellCastingAbility;
    }
  }

  /** The advancement record on the generated item data, initialised if the template did not provide one. */
  protected get _advancementData(): Record<string, I5eAdvancement> {
    this.data.system.advancement ??= {};
    return this.data.system.advancement;
  }

  _addAdvancement(advancement: I5eAdvancement) {
    if (!advancement._id) advancement._id = foundry.utils.randomID();
    this._advancementData[advancement._id] = advancement;
  }

  _addAdvancements(advancements: I5eAdvancement[]) {
    advancements.forEach((advancement) => {
      this._addAdvancement(advancement);
    });
  }

  /**
   * The core traits ("Core Paladin Traits", 2014 "Proficiencies") are not items of their own; the
   * class keeps their proficiency advancements, split by `classRestriction` for multiclassing.
   */
  static isClassOwnedAdvancementFeature(name: string): boolean {
    const featureName = utils.nameString(name);
    return featureName === "Proficiencies" || (/^Core .+ Traits$/).test(featureName);
  }

  /**
   * The feature whose item carries an advancement built from `feature`. DDB repeats some features
   * at later levels under a level prefix ("6: Expertise"); those repeats are not items of their
   * own, so their advancements join the first feature of the same name, as the dnd5e content keeps
   * all of a feature's levels on one item.
   */
  _advancementOwnerFeature(feature: IDDBClassDefinitionFeature): IDDBClassDefinitionFeature {
    const baseName = (/^\d+: (.*)$/).exec(utils.nameString(feature.name))?.[1]?.trim();
    if (!baseName) return feature;
    const base = this.classFeatures
      .filter((f) => utils.nameString(f.name) === baseName)
      .sort((a, b) => (a.requiredLevel ?? 0) - (b.requiredLevel ?? 0))[0];
    return base ?? feature;
  }

  /**
   * Record an advancement built from a class feature. Core trait advancements stay on the class;
   * everything else is held for the feature's own item. Feature advancement ids are derived from
   * the class, owning feature and advancement shape so a re-import or re-munch writes the same
   * ids over the previous ones instead of adding copies.
   */
  _addFeatureAdvancement(feature: IDDBClassDefinitionFeature, advancement: I5eAdvancement) {
    if (DDBBaseClass.isClassOwnedAdvancementFeature(feature.name)) {
      this._addAdvancement(advancement);
      return;
    }
    const owner = this._advancementOwnerFeature(feature);
    // a feature dropped once its options are built (Pact Boon) has no item, on the character or in
    // the compendium, to hold its advancements, so its option choice stays on the class
    if (DDBBaseClass.DISCARD_FEATURE_AFTER_CHOICES.includes(utils.nameString(owner.name))) {
      this._addAdvancement(advancement);
      return;
    }
    let entry = this.ownedFeatureAdvancements.get(owner.id);
    if (!entry) {
      entry = { feature: owner, advancements: [] };
      this.ownedFeatureAdvancements.set(owner.id, entry);
    }
    FeatureAdvancements.hold(entry.advancements, advancement, [this.ddbClassDefinition.id, owner.id], { withClassRestriction: true });
  }

  /** Hold an advancement for the named class feature, or keep it on the class when the feature is missing. */
  _addAdvancementToFeature(featureName: string, advancement: I5eAdvancement) {
    const feature = this.classFeatures.find((f) => utils.nameString(f.name) === featureName);
    if (feature) this._addFeatureAdvancement(feature, advancement);
    else this._addAdvancement(advancement);
  }

  /** Every feature-held advancement, for fixes that adjust advancements wherever they live. */
  get _ownedFeatureAdvancementList(): I5eAdvancement[] {
    return Array.from(this.ownedFeatureAdvancements.values()).flatMap((entry) => entry.advancements);
  }

  /**
   * The feature advancements to write onto the compendium copies of this class's features, with
   * the per-character values removed. Features with no compendium document are left out; the
   * compendium entry is written by the feature munch, before the class.
   */
  _featureAdvancementPatches(): IDDBFeatureAdvancementPatch[] {
    const patches: IDDBFeatureAdvancementPatch[] = [];
    for (const entry of this.ownedFeatureAdvancements.values()) {
      const match = this.getFeatureCompendiumMatch(entry.feature);
      if (!match?.uuid) {
        logger.debug(`No compendium feature for ${entry.feature.name}, its advancements stay off the compendium`, { entry });
        continue;
      }
      patches.push({ uuid: match.uuid, advancements: FeatureAdvancements.withoutValues(entry.advancements) });
    }
    return patches;
  }

  /**
   * Load a compendium's index with the fields the matchers read (`_indexFilter`, unless a filter
   * is passed). Foundry merges the fields of every getIndex call into the cached index, so a
   * narrower request would leave matching dependent on what earlier imports in the same session
   * happened to index.
   */
  async _buildCompendiumIndex(type: TBaseClassCompendiumTypes, indexFilter?: IIndexFilter) {
    if (indexFilter && Object.keys(indexFilter).length > 0) this._indexFilter[type] = indexFilter;
    if (!this._compendiums[type]) return;
    await this._compendiums[type].getIndex(this._indexFilter[type]);
  }

  async _generateDescriptionStub(character: I5ePCData) {
    const description = (this.data.system.description ??= { value: "", chat: "" });
    description.value = "<h1>Description</h1>";
    description.value += this.ddbClass.definition.description;
    // this excludes the subclass features
    description.value += await this._buildClassFeaturesDescription();
    // not all classes have equipment descriptions
    if (this.ddbClass.definition.equipmentDescription && !this.isSubClass && this.is2014) {
      description.value += `<h1>Starting Equipment</h1>\n${this.ddbClass.definition.equipmentDescription}\n\n`;
    }

    if (character) {
      // parse only returns undefined for empty text, and the description always has content here
      const parsed = DDBTemplateStrings.parse(
        this.ddbData,
        character,
        description.value,
        this.ddbClass,
      );
      if (parsed) description.value = parsed.text;
    }
  }

  _processSources() {
    const sources = this.ddbClassDefinition.sources ?? [];
    const sourceIds = sources.map((sm) => sm.sourceId);
    this.legacy = CONFIG.DDB.sources.some((ddbSource) =>
      sourceIds.includes(ddbSource.id)
      && DICTIONARY.sourceCategories.legacy.includes(ddbSource.sourceCategoryId),
    );
    // an unsourced homebrew subclass has no ruleset of its own and plays by its class's rules
    const rulesDefinition = this.isSubClass && DDBSources.homebrewIs2014(this.ddbClassDefinition) !== null
      ? this.ddbParentClassDefinition
      : this.ddbClassDefinition;
    this.is2014 = DDBSources.homebrewIs2014(rulesDefinition)
      ?? (rulesDefinition.sources ?? []).every((s) => DDBSources.is2014Source(s));
    this.is2024 = !this.is2014;
  }

  constructor(ddbData: IDDBData, classId: number,
    { addToCompendium = null, compendiumImportTypes = null,
      updateCompendiumItems = null, isMuncher, collectOnly = false }: { addToCompendium?: boolean | null; compendiumImportTypes?: string[] | null; updateCompendiumItems?: boolean | null; isMuncher?: boolean; collectOnly?: boolean } = {},
  ) {
    this.addToCompendium = addToCompendium ?? false;
    if (compendiumImportTypes) this.compendiumImportTypes = compendiumImportTypes;
    this.updateCompendiumItems = updateCompendiumItems ?? utils.getSetting<boolean>("character-update-policy-update-add-features-to-compendiums");
    this.collectOnly = collectOnly;

    // setup ddb source
    this.isMuncher = isMuncher ?? this.isMuncher;
    this.ddbData = ddbData;
    const ddbClass = ddbData.character.classes.find((c) => c.definition.id === classId);
    if (!ddbClass) {
      throw new Error(`DDBBaseClass: Unable to find class with definition id ${classId} in the character data`);
    }
    this.ddbClass = ddbClass;
    this.ddbParentClassDefinition = this.ddbClass.definition;
    this.ddbClassDefinition = this.ddbClass.definition;
    this.name = this.ddbClassDefinition.name;
    this.className = this.ddbClass.definition.name;
    this._processSources();

    // quick helpers
    this.classFeatureIds = this.ddbClass.definition.classFeatures.map((f) => f.id);
    const subclassDefinition = this.ddbClass.subclassDefinition;
    this.subClassFeatureIds = subclassDefinition && subclassDefinition.name
      ? this.ddbClass.classFeatures
        .filter((f) => f.definition.classId === subclassDefinition.id)
        .map((f) => f.definition.id)
      : [];

    this._generateDataStub();

    this.dictionary = DICTIONARY.actor.class[this.is2014 ? "2014" : "2024"].find((c) => c.name === this.ddbClassDefinition.name) ?? {
      name: "Generic",
      multiclassSkill: 0,
      multiclassTool: 0,
    };

    this.advancementHelper = new AdvancementHelper({
      ddbData,
      type: "class",
      isMuncher: this.isMuncher,
      dictionary: this.dictionary,
    });

    this.SPECIAL_ADVANCEMENTS = DDBBaseClass.SPECIAL_ADVANCEMENTS;
    this.NOT_ADVANCEMENT_FOR_FEATURE = DDBBaseClass.NOT_ADVANCEMENT_FOR_FEATURE;
    this.NO_ADVANCEMENT_2014 = DDBBaseClass.NO_ADVANCEMENT_2014;
    this.NO_ADVANCEMENT_2024 = DDBBaseClass.NO_ADVANCEMENT_2024;

    this.isStartingClass = this.ddbClass.isStartingClass;

  }

  // this excludes any class/sub class features
  _determineClassFeatures() {
    this._excludedFeatureIds = this.isSubClass
      ? this.classFeatureIds
      : this.subClassFeatureIds;

    this.classFeatures = this.getClassFeatures(this._excludedFeatureIds);
  }

  isMartialArtist() {
    return this.classFeatures.some((feature) => feature.name === "Martial Arts");
  }

  /**
   * Retrieves the class features, excluding the ones specified by their IDs.
   *
   * @param {Array} excludedIds An array of IDs of class features to exclude (default: [])
   * @returns {Array} An array of class features
   */
  getClassFeatures(excludedIds: number[] = []): IDDBClassDefinitionFeature[] | any[] { // TODO classOptions on ddbData
    const excludedFeatures = this.ddbData.character.optionalClassFeatures
      .filter((f) => f.affectedClassFeatureId)
      .map((f) => f.affectedClassFeatureId);

    const optionFeatures = this.ddbData.classOptions
      ? this.ddbData.classOptions
        .filter((feature) => feature.classId === this.ddbClassDefinition.id && !excludedIds.includes(feature.id))
      : [];

    const classFeatures = this.ddbClass.classFeatures
      .filter((feature) =>
        !excludedFeatures.includes(feature.definition.id)
        && !excludedIds.includes(feature.definition.id)
        && feature.definition.classId === this.ddbClassDefinition.id,
      )
      .map((feature) => feature.definition);

    return classFeatures.concat(optionFeatures)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .sort((a, b) => a.requiredLevel - b.requiredLevel);
  }

  /**
   * Finds a match in the compendium features for the given feature.
   *
   * @param {IDDBClassDefinitionFeature} feature The feature to find a match for.
   * @returns {TIndexEntry | null | undefined} - The matched feature, or undefined if no match is found.
   */
  getFeatureCompendiumMatch(feature: IDDBClassDefinitionFeature): TIndexEntry | null | undefined {
    const featuresCompendium = this._compendiums.features;
    if (!featuresCompendium) {
      return null;
    }

    const featureName = utils.nameString(feature.name);
    const findFeatures = (excludeFlags = {}, looseMatch = true) => {
      const results = featuresCompendium.index.filter((match) => {
        const matchFlags = foundry.utils.getProperty(match, "flags.ddbimporter.featureMeta") as IDDBImporterFlags
          ?? foundry.utils.getProperty(match, "flags.ddbimporter") as IDDBImporterFlags;
        if (!matchFlags) return false;
        const matchName: string = (foundry.utils.getProperty(matchFlags, "originalName") as string)?.trim()
          ?? ((foundry.utils.getProperty(match, "name") as string) ?? "").trim();
        const nameMatch = featureName.toLowerCase() === matchName.toLowerCase();
        const isIdMatch = feature.id === matchFlags.id;
        if (looseMatch) {
          if (!nameMatch) {
            const containsMatch = featureName.toLowerCase().includes(matchName.toLowerCase());
            if (!containsMatch || !isIdMatch) return false;
          }
        } else if (!nameMatch || !isIdMatch) {
          // the exact pass breaks ties between features DDB ships twice under two ids (Vitality
          // of the Tree as 10292408 and 13279415), so it needs both the name and the id
          return false;
        }
        for (const [key, value] of Object.entries(excludeFlags)) {
          if (foundry.utils.getProperty(matchFlags, key) === value) return false;
        }

        const featureClassMatch = !this.isSubClass
          && matchFlags.classId == this.ddbClassDefinition.id;
        const featureSubclassMatch = this.isSubClass
          && matchFlags.subClassId == this.ddbClassDefinition.id;
        return featureClassMatch || featureSubclassMatch;
      });
      return results;
    };

    const exactMach = findFeatures.call(this, {}, false);
    const firstPass = findFeatures.call(this);

    if (firstPass.length === 1) {
      return firstPass[0];
    } else if (firstPass.length > 1) {
      const secondPass = findFeatures.call(this, {
        "isChoice": true,
      });

      // a document built from a DDB action of the same name carries the feature's id only in its
      // featureMeta (College of Whispers' Psychic Blades); the feature's own document holds it as its id
      const ownDocument = secondPass.filter((match) =>
        foundry.utils.getProperty(match, "flags.ddbimporter.id") == feature.id,
      );

      if (secondPass.length === 1) {
        return secondPass[0];
      } else if (secondPass.length > 1 && exactMach.length === 1) {
        return exactMach[0];
      } else if (ownDocument.length === 1) {
        return ownDocument[0];
      } else if (secondPass.length > 1) {
        logger.error(`Multiple compendium feature matches found for feature ${feature.name}, even after filtering choices.`, {
          firstPass,
          secondPass,
          feature,
          this: this,
        });
      } else {
        logger.warn(`No compendium feature matches found for feature ${feature.name}, using first match.`, {
          firstPass,
          secondPass,
          feature,
          this: this,
        });
      }


    }
    return null;
  }

  getCompendiumIxByFlags(compendiums: TBaseClassCompendiumTypes[], flags: Record<string, string | number | boolean>): TIndexEntry | null {
    for (const compendium of compendiums) {
      if (!this._compendiums[compendium]) {
        continue;
      }
      logger.verbose(`Searching for feature with flags in ${compendium}:`, flags);

      const match = this._compendiums[compendium].index.find((i: TIndexEntry) => indexFlagsMatch(i, flags));
      if (match) return match;
    }
    return null;
  }

  /** Every index entry in the compendiums whose ddbimporter flags hold all the given values. */
  getCompendiumIxsByFlags(compendiums: TBaseClassCompendiumTypes[], flags: Record<string, string | number | boolean>): TIndexEntry[] {
    return compendiums.flatMap((compendium) => this._compendiums[compendium]?.index
      .filter((i: TIndexEntry) => indexFlagsMatch(i, flags)) ?? []);
  }

  getFeatCompendiumMatch(featName: string): TIndexEntry | null | undefined {
    // return null rather than [] - an empty array is truthy, and callers
    // treat a truthy return as a real compendium match
    if (!this._compendiums.feats) {
      return null;
    }
    const smallName = featName.trim().toLowerCase();
    return this._compendiums.feats.index.find((match) =>
      ((foundry.utils.hasProperty(match, "flags.ddbimporter.originalName")
        && smallName == (foundry.utils.getProperty(match, "flags.ddbimporter.originalName") as string).trim().toLowerCase())
        || (!foundry.utils.hasProperty(match, "flags.ddbimporter.originalName")
          && (smallName == (match.name as string).trim().toLowerCase()
          || smallName.split(":")[0].trim() == (match.name as string).trim().toLowerCase()))
      ),
    );
  }

  async _buildClassFeaturesDescription() {
    logger.debug(`Parsing ${this.name} features`);
    let description = "<h1>Class Features</h1>\n\n";
    const classFeatures: string[] = [];

    this.classFeatures.forEach((feature) => {
      const classFeaturesAdded = classFeatures.some((f) => f === feature.name);

      if (!classFeaturesAdded && !this._excludedFeatureIds.includes(feature.id)) {
        const featureMatch = this.getFeatureCompendiumMatch(feature);
        const levelName = (/^\d+/).test(feature.name)
          ? feature.name
          : `${feature.requiredLevel}: ${feature.name}`;
        const title = featureMatch?.uuid
          ? `<p><b>@UUID[${featureMatch.uuid}]{Level ${levelName}}</b></p>`
          : `<p><b>Level ${levelName}</b></p>`;
        description += `${title}\n${feature.description}\n\n`;
        classFeatures.push(feature.name);
      }
    });

    return description;
  }

  // ADVANCEMENT FUNCTIONS


  async _generateFeatureAdvancementFromCompendiumMatch(feature: IDDBClassDefinitionFeature) {
    logger.debug(`Trying to generate advancement for feature: ${feature.name}`);
    const featureMatch = this.getFeatureCompendiumMatch(feature);
    if (!featureMatch) {
      if (this.isMuncher && this.addToCompendium) {
        logger.warn(`Could not find feature advancement match for feature ${feature.name}`);
      } else {
        logger.debug(`No feature advancement match found for feature ${feature.name}, skipping.`);
      }
      return;
    }
    if (this.featureAdvancementUuids.has(featureMatch.uuid)) return;
    this.featureAdvancementUuids.add(featureMatch.uuid);
    const levelAdvancement = this.featureAdvancements.findIndex((advancement) => advancement.level === feature.requiredLevel);

    if (levelAdvancement == -1) {
      const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemGrantAdvancement);
      // dnd5e BaseAdvancement initialises _id via randomID, the field type just allows null
      const advancementId = advancement._id;
      if (advancementId && featureMatch.name) {
        this._advancementMatches.features[advancementId] = {};
        this._advancementMatches.features[advancementId][featureMatch.name] = featureMatch.uuid;
      }

      const update = {
        configuration: {
          items: [{ uuid: featureMatch.uuid }],
        },
        value: {},
        level: feature.requiredLevel ?? 0,
        name: "Features",
        icon: "",
        classRestriction: "",
      } as I5eAdvancement;
      advancement.updateSource(update as any);
      this.featureAdvancements.push(advancement.toObject() as I5eAdvancement);
    } else {
      const existingAdvancement = this.featureAdvancements[levelAdvancement];
      // DDB ships some features twice under two ids (Vitality of the Tree), and each copy has its
      // own compendium document; the level grants the feature once
      if (existingAdvancement._id && featureMatch.name
        && this._advancementMatches.features[existingAdvancement._id]?.[featureMatch.name]) {
        logger.debug(`Feature ${featureMatch.name} is already granted at level ${feature.requiredLevel}, skipping DDB's second copy`);
        return;
      }
      const existingConfig = existingAdvancement.configuration as I5eAdvItemGrantConfig;
      (existingConfig.items ??= []).push({ uuid: featureMatch.uuid, optional: false });
      if (existingAdvancement._id && featureMatch.name) {
        this._advancementMatches.features[existingAdvancement._id][featureMatch.name] = featureMatch.uuid;
      }
    }

  }


  async _generateFeatureAdvancement(feature: IDDBClassDefinitionFeature, choices: IDDBChoiceEntry[]) {
    // DDB includes empty subclass/feature placeholders even when no item choice exists.
    choices = choices.filter((choice) => choice.optionIds.length > 0);
    if (choices.length === 0) return;
    logger.debug(`Generating choice feature advancement for feature ${feature.name} with ${choices.length} choices`);
    // console.warn({
    //   this: this,
    //   feature: feature,
    //   choices: choices,
    //   choiceMap: this.choiceMap,
    // })
    // logger.verbose(`Generating feature advancement for feature ${feature.name} with choices:`, choices);
    const keys = new Set();
    const version = this.is2014 ? "2014" : "2024";
    const uuids = new Set();
    const configChoices: Record<string, I5eAdvItemChoiceLevelConfig> = {};
    let lowestLevel = 0;

    for (const choice of choices) {
      // build a list of options for each choice
      const choiceRegex = /level (\d+) /i;
      const choiceLevel = (choice.label ?? "").match(choiceRegex);
      const level = choiceLevel && choiceLevel.length > 1
        ? parseInt(choiceLevel[1])
        : (feature.requiredLevel ?? 0);
      const currentCount = parseInt(String(configChoices[level]?.count ?? 0));

      if (lowestLevel === 0) lowestLevel = level;
      if (level < lowestLevel) lowestLevel = level;

      configChoices[level] = { count: currentCount + 1, replacement: false };

      const key = `${choice.componentTypeId}-${choice.type}-${feature.requiredLevel ?? 0}-${level}`;
      const choiceDefinition = this.ddbData.character.choices.choiceDefinitions.find((def) => def.id === `${choice.componentTypeId}-${choice.type}`);
      if (!choiceDefinition) {
        logger.warn(`Could not find choice definition for ${key}`);
        continue;
      }
      const choiceOptions = choiceDefinition.options
        .filter((o) => choice.optionIds.includes(o.id));

      if (choiceOptions.length === 0) {
        logger.warn(`Could not find choice options for ${key} with option Ids: ${choice.optionIds.join(", ")}`);
        continue;
      }
      keys.add(key);

      const features = [];
      for (const option of choiceOptions) {
        logger.verbose(`Finding feature for choice option ${option.id} (${option.label}) for feature ${feature.name}`, option);
        const compendiumFeature = this.getCompendiumIxByFlags(["features"], { // action feature
          componentId: option.id,
          is2014: this.is2014,
          is2024: this.is2024,
          classId: this.ddbParentClassDefinition.id,
        })
        ?? this.getCompendiumIxByFlags(["features"], { // choice feature
          "isChoice": true,
          classId: this.ddbParentClassDefinition.id,
          "dndbeyond.choice.optionId": option.id,
        }) ?? this.getCompendiumIxByFlags(["feats"], { // feat choice
          id: option.id,
        });
        if (compendiumFeature) {
          features.push(compendiumFeature);
          uuids.add(compendiumFeature.uuid);
        } else if (this.isMuncher && this.addToCompendium) {
          logger.debug(`Could not find choice feature option id ${option.id} (${option.label}) for feature ${feature.name}`);
        }
      }

      this.choiceMap.set(key, features);
      foundry.utils.setProperty(CONFIG.DDBI, `muncher.debug.class.${this.name}${version}.feature.${feature.name}.compendiumChoices`, features);
    }

    // DDB lists only the options the character could take when it was read, so options gated
    // behind another pick (Thirsting Blade behind Pact of the Blade) are missing from its offer.
    // Every munched option of the feature joins the pool; dnd5e checks each one's prerequisites
    // when it is picked.
    if (uuids.size > 0) {
      const siblings = this.getCompendiumIxsByFlags(["features"], {
        id: feature.id,
        isChoice: true,
        classId: this.ddbParentClassDefinition.id,
        ...(this.is2014 ? { is2014: true } : { is2024: true }),
      });
      for (const sibling of siblings) uuids.add(sibling.uuid);
    }

    if (uuids.size === 0) {
      logger.warn(`No valid features found for advancement of feature ${feature.name}, you can ignore this message unless you think this feature should offer an advancement choice.`);
      // console.warn({
      //   this: this,
      //   feature: feature,
      //   choices: choices,
      //   choiceMap: this.choiceMap,
      // })
      return;
    }
    if (Object.keys(configChoices).length === 0) {
      logger.warn(`No valid choices found for advancement of feature ${feature.name}, you can ignore this message unless you think this feature should offer an advancement choice.`);
      return;
    }

    const forceReplace = DDBBaseClass.FORCE_ADVANCEMENT_REPLACE.includes(feature.name);
    this.configChoices[feature.name] = AdvancementHelper.getChoiceReplacements(feature.description ?? feature.snippet ?? "", lowestLevel, configChoices, forceReplace);
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemChoiceAdvancement);

    const source: I5eAdvancement = {
      name: utils.nameString(feature.name),
      hint: feature.snippet ?? feature.description ?? "",
      configuration: {
        restriction: {
          type: "class",
          subtype: DDBFeatureMixin.getFeatureSubtype(feature.name, "class", true) ?? undefined,
        },
        choices: configChoices,
        type: "feat",
        pool: Array.from(uuids as Set<string>).map((f) => {
          return { uuid: f };
        }),
        allowDrops: true,
      },
      icon: "icons/magic/symbols/cog-orange-red.webp",
    };
    advancement.updateSource(source as any);

    // console.warn(`Generated choice advancement for feature ${feature.name}:`, {
    //   advancement,
    //   this: this,
    //   feature,
    //   choices,
    //   uuids,
    // });


    // TODO: handle chosen advancements on non muncher classes
    this._addFeatureAdvancement(feature, advancement.toObject() as I5eAdvancement);

  }

  async _generateFeatureAdvancements() {
    logger.debug(`Parsing ${this.name} features for advancement`);
    this.featureAdvancements = [];

    const version = this.is2014 ? "2014" : "2024";

    const classFeatures = this.classFeatures.filter((feature) =>
      !DDBBaseClass.EXCLUDED_FEATURE_ADVANCEMENTS.includes(feature.name)
      || (this.is2014 && DDBBaseClass.EXCLUDED_FEATURE_ADVANCEMENTS_2014.includes(feature.name)));
    const grantedFeatures = this.classFeatures.filter((feature) =>
      classFeatures.includes(feature) || DDBBaseClass.GRANTED_FEATURE_ITEMS.includes(utils.nameString(feature.name)));
    for (const feature of grantedFeatures) {
      await this._generateFeatureAdvancementFromCompendiumMatch(feature);
    }
    this._addAdvancements(this.featureAdvancements);

    // console.warn({
    //   this: this,
    //   featureAdvancements: foundry.utils.deepClone(this.featureAdvancements),
    // });

    // for choice features such as fighting styles:
    // for each feature with typ3 choices, build an item choice advancement
    // then search for matching features from the choicedefintiions.
    for (const feature of classFeatures) {
      // console.warn(feature);
      const choices = (this.ddbData.character.choices.class ?? [])
        .filter((choice) =>
          choice.type === 3 // class choice feature
          && (!choice.defaultSubtypes || choice.defaultSubtypes.length === 0) // this kind of feature grants a fixed thing
          && choice.componentId === feature.id,
        );
      if (choices.length === 0) continue;


      // TODO: determine if different features at each level, if so, create multiple advancements
      await this._generateFeatureAdvancement(feature, choices);
    }

    foundry.utils.setProperty(CONFIG.DDBI, `muncher.debug.class.${this.name}${version}.choiceMap`, this.choiceMap);


  }

  _generateScaleValueAdvancementsFromFeatures() {
    const specialFeatures: I5eAdvancement[] = [];
    // scales the system content keeps on the feature's own item, under the feature's identifier
    const featureHeld: { feature: IDDBClassDefinitionFeature; advancement: I5eAdvancement }[] = [];
    const advancements: I5eAdvancement[] = this.classFeatures
      .filter((feature) => (feature.levelScales?.length ?? 0) > 0)
      .filter((feature) => !this.NOT_ADVANCEMENT_FOR_FEATURE.includes(feature.name))
      .filter((feature) => !DDBBaseClass.HAND_BUILT_FEATURE_SCALES.includes(utils.nameString(feature.name)))
      .map((feature) => {
        const generated = AdvancementHelper.generateScaleValueAdvancement(feature);
        if (!generated) {
          logger.warn(`Unable to generate scale value advancement for feature ${feature.name}`, { feature });
          return null;
        }
        logger.debug(`Generated scale value advancement for feature ${feature.name}`, { generated });
        if (!generated.name) return generated;
        let advancement: I5eAdvancement = generated;
        const specialLookup = this.SPECIAL_ADVANCEMENTS[generated.name];
        if (specialLookup) {
          logger.debug(`Found special advancement for ${generated.name}`, { specialLookup, generated });
          if (specialLookup.additionalAdvancements) {
            (specialLookup.additionalFunctions ?? []).forEach((fn) => {
              specialFeatures.push(fn(generated));
            });
          }
          if (specialLookup.fixFunction) {
            advancement = specialLookup.fixFunction(advancement, specialLookup.functionArgs);
          }
          if (specialLookup.fixFunctions) {
            specialLookup.fixFunctions.forEach((fn) => {
              advancement = fn.fn(advancement, fn.args);
            });
          }
        }
        // a scale counting the uses of the feature's own action is a dnd5e "usage" scale, with the
        // action's rest as its period
        const usesAction = DDBDataUtils.levelScaleUsesAction(this.ddbData, feature, this.ddbClass.level);
        if (usesAction) {
          const period = DICTIONARY.resets.find((r) => r.id === usesAction.limitedUse?.resetType)?.value ?? "";
          advancement = AdvancementHelper.toUsageScale(advancement, ["sr", "lr"].includes(period) ? period : "");
        }
        const featureScale = DICTIONARY.parsing.featureScaleValues[utils.nameString(feature.name)];
        if (featureScale) {
          foundry.utils.setProperty(advancement, "configuration.identifier", featureScale);
          featureHeld.push({ feature, advancement });
          return null;
        }
        return advancement;
      })
      .filter((a): a is I5eAdvancement => a !== null)
      .filter((a) =>
        (this.is2014 && !this.NO_ADVANCEMENT_2014.includes((a.configuration as I5eAdvConfig)?.identifier ?? ""))
        || (!this.is2014 && !this.NO_ADVANCEMENT_2024.includes((a.configuration as I5eAdvConfig)?.identifier ?? "")),
      );

    // a printing whose feature has no DDB level scale still needs the hand-built scales the
    // special entry adds beside the generated one (the 2014 Misfortunist and its jinx points)
    for (const feature of this.classFeatures) {
      if ((feature.levelScales?.length ?? 0) > 0) continue;
      const specialLookup = this.SPECIAL_ADVANCEMENTS[feature.name];
      (specialLookup?.withoutScaleFunctions ?? []).forEach((fn) => {
        specialFeatures.push(fn());
      });
    }

    this._addAdvancements(advancements);
    this._addAdvancements(specialFeatures);
    for (const { feature, advancement } of featureHeld) this._addFeatureAdvancement(feature, advancement);
  }

  /** The identifier of the cantrips known scale; DDBSubClass names a few as their book does. */
  get cantripsScaleIdentifier(): string {
    return "cantrips-known";
  }

  _generateScaleValueSpellAdvancements() {
    const spellRules = this.spellRules;
    if (!spellRules) return;

    // max prepared
    const preparedSpellMaxes = this.preparedSpellMaxes;
    if (preparedSpellMaxes.filter((a) => a).length > 1) {
      const scale: Record<string, I5eAdvScaleValueEntry> = {};
      const advancement: I5eAdvancement = {
        _id: foundry.utils.randomID(),
        type: "ScaleValue",
        configuration: {
          distance: { units: "" },
          identifier: "max-prepared",
          type: "number",
          scale,
        },
        value: {},
        name: "Prepared Spells",
        icon: null,
      };
      for (let i = 1; i < preparedSpellMaxes.length; i += 1) {
        const value = preparedSpellMaxes[i];
        if (value === 0) continue;
        const previousValue = preparedSpellMaxes[i - 1];
        if (value === previousValue) continue;
        scale[i] = {
          value,
        };
      }
      this._addAdvancement(advancement);
    }

    // cantrips-known
    if (spellRules.levelCantripsKnownMaxes) {
      const scale: Record<string, I5eAdvScaleValueEntry> = {};
      const advancement: I5eAdvancement = {
        _id: foundry.utils.randomID(),
        type: "ScaleValue",
        configuration: {
          distance: { units: "" },
          identifier: this.cantripsScaleIdentifier,
          type: "number",
          scale,
        },
        value: {},
        name: "Cantrips",
        icon: null,
      };
      for (let i = 1; i < spellRules.levelCantripsKnownMaxes.length; i += 1) {
        const value = spellRules.levelCantripsKnownMaxes[i];
        if (value === 0) continue;
        const previousValue = spellRules.levelCantripsKnownMaxes[i - 1];
        if (value === previousValue) continue;
        scale[i] = {
          value,
        };
      }
      this._addAdvancement(advancement);
    }

    // spells-known
    if (spellRules.levelSpellKnownMaxes) {
      const scale: Record<string, I5eAdvScaleValueEntry> = {};
      const advancement: I5eAdvancement = {
        _id: foundry.utils.randomID(),
        type: "ScaleValue",
        configuration: {
          distance: { units: "" },
          identifier: "spells-known",
          type: "number",
          scale,
        },
        value: {},
        name: "Spells Known",
        icon: null,
      };
      for (let i = 1; i < spellRules.levelSpellKnownMaxes.length; i += 1) {
        const value = spellRules.levelSpellKnownMaxes[i];
        if (value === 0) continue;
        const previousValue = spellRules.levelSpellKnownMaxes[i - 1];
        if (value === previousValue) continue;
        scale[i] = {
          value,
        };
      }
      this._addAdvancement(advancement);
    }
  }

  _generateHTMLSaveAdvancement() {
    const advancements: I5eAdvancement[] = [];
    // FUTURE ENHANCEMENT FOR BULK: Add what to do if no mods supplied
    this._addAdvancements(advancements);
  }

  _generateSaveAdvancement(feature: IDDBClassDefinitionFeature, availableToMulticlass: boolean, level: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: level,
      availableToMulticlass,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);
    return this.advancementHelper.getSaveAdvancement({ feature, mods, availableToMulticlass, level });
  }

  _generateSaveAdvancements() {
    for (let i = 0; i <= 20; i++) {
      [true, false].forEach((availableToMulticlass) => {
        if (!availableToMulticlass && i > 1) return;
        const proficiencyFeatures = this._proficiencyFeatures.filter((f) => f.requiredLevel === i);

        for (const proficiencyFeature of proficiencyFeatures) {
          const advancement = this._generateSaveAdvancement(proficiencyFeature, availableToMulticlass, i);
          // core traits stay on the class; a later feature (Slippery Mind) holds its own saves
          if (advancement) this._addFeatureAdvancement(proficiencyFeature, advancement.toObject() as I5eAdvancement);
        }
      });
    }
  }

  _generateSkillAdvancement(feature: IDDBClassDefinitionFeature, availableToMulticlass: boolean, i: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: i,
      availableToMulticlass: availableToMulticlass === false ? null : true,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);
    const skillExplicitMods = mods.filter((mod) =>
      mod.type === "proficiency"
      && DICTIONARY.actor.skills.map((s) => s.subType).includes(mod.subType),
    );
    // "choose-a-<class>-skill", "choose-a-barbarian-skill-proficiency", "choose-nature-or-survival"...
    const skillChooseMods = mods.filter((mod) =>
      mod.type === "proficiency" && AdvancementHelper.isSkillChoiceSubType(mod.subType),
    );
    const skillMods = skillChooseMods.concat(skillExplicitMods);

    return this.advancementHelper.getSkillAdvancement({
      mods: skillMods,
      feature,
      availableToMulticlass,
      level: i,
    });
  }

  _generateSkillAdvancements() {
    for (let i = 0; i <= 20; i++) {
      [true, false].forEach((availableToMulticlass) => {
        if ((!availableToMulticlass && i > 1)) return;
        if (this.isSubClass && !availableToMulticlass) return;
        const skillFeatures = this._proficiencyFeatures.filter((f) => f.requiredLevel === i);

        for (const feature of skillFeatures) {
          const baseProficiency = AdvancementHelper.isBaseProficiency(feature);
          if (availableToMulticlass
            && baseProficiency
            && this.dictionary.multiclassSkill === 0

          ) continue;
          const advancement = this._generateSkillAdvancement(feature, availableToMulticlass, i);
          if (advancement) this._addFeatureAdvancement(feature, advancement.toObject() as I5eAdvancement);
        }
      });
    }
  }

  _generateLanguageAdvancement(feature: IDDBClassDefinitionFeature, level: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: level,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);

    return this.advancementHelper.getLanguageAdvancement(mods, feature, level);
  }

  _generateLanguageAdvancements() {
    for (let i = 0; i <= 20; i++) {
      const languageFeatures = this._languageFeatures.filter((f) => f.requiredLevel === i);

      for (const feature of languageFeatures) {
        const advancement = this._generateLanguageAdvancement(feature, i);
        if (advancement) this._addFeatureAdvancement(feature, advancement.toObject() as I5eAdvancement);
      }
    }
  }

  /** Whether a built Trait advancement grants or offers anything. */
  static _traitAdvancementHasContent(advancement: { toObject: () => unknown } | null | undefined): boolean {
    if (!advancement) return false;
    const configuration = (advancement.toObject() as I5eAdvancement).configuration as I5eAdvTraitConfig | undefined;
    const grants = (configuration?.grants ?? []) as unknown as string[] | Set<string>;
    const grantCount = Array.isArray(grants) ? grants.length : grants.size;
    return grantCount > 0 || (configuration?.choices?.length ?? 0) > 0;
  }

  /**
   * "Bonus Proficiency" is a shared feature name: one subclass offers a skill or a language, others
   * grant a fixed skill (Arcana, Perception, Stealth), a skill choice, or armor and weapons (built by
   * the armor and weapon passes). The skill-or-language offer merges the language pool into the skill
   * choice; otherwise whichever half exists is kept, and a feature with neither is left to the other
   * passes.
   */
  _generateSkillOrLanguageAdvancements() {
    for (let i = 0; i <= 20; i++) {
      const skillFeatures = this._languageOrSkillFeatures.filter((f) => f.requiredLevel === i);

      for (const feature of skillFeatures) {
        const skillAdvancement = this._generateSkillAdvancement(feature, true, i);
        const languageAdvancement = this._generateLanguageAdvancement(feature, i);
        const hasSkill = DDBBaseClass._traitAdvancementHasContent(skillAdvancement);
        const hasLanguage = DDBBaseClass._traitAdvancementHasContent(languageAdvancement);

        const advancement = skillAdvancement && hasSkill ? skillAdvancement.toObject() as I5eAdvancement : null;
        const advPool = (advancement?.configuration as I5eAdvTraitConfig | undefined)?.choices?.[0]?.pool;
        const languageData = languageAdvancement && hasLanguage ? languageAdvancement.toObject() as I5eAdvancement : null;
        const languagePool = (languageData?.configuration as I5eAdvTraitConfig | undefined)?.choices?.[0]?.pool;

        if (advancement && advPool && languagePool) {
          advPool.push(...languagePool);
          this._addFeatureAdvancement(feature, advancement);
        } else if (advancement) {
          this._addFeatureAdvancement(feature, advancement);
        } else if (languageData) {
          this._addFeatureAdvancement(feature, languageData);
        } else {
          logger.debug(`No skill or language proficiency in ${feature.name} at level ${i}`, { feature });
        }
      }
    }
  }

  _generateToolAdvancement(feature: IDDBClassDefinitionFeature, availableToMulticlass: boolean, level: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: level,
      availableToMulticlass: availableToMulticlass === false ? null : true,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);
    return this.advancementHelper.getToolAdvancement({
      mods: mods,
      feature,
      availableToMulticlass,
      level,
    });
  }

  _generateToolAdvancements() {
    for (let i = 0; i <= 20; i++) {
      for (const availableToMulticlass of [true, false]) {
        // multiclass only profs only at level 1
        if (!availableToMulticlass && i > 1) continue;
        if (this.isSubClass && !availableToMulticlass) continue;
        const toolFeatures = this._toolFeatures.filter((f) => f.requiredLevel === i);

        for (const feature of toolFeatures) {
          const advancement = this._generateToolAdvancement(feature, availableToMulticlass, i);
          if (advancement) this._addFeatureAdvancement(feature, advancement.toObject() as I5eAdvancement);
        }
      }
    }
  }

  _generateArmorAdvancement(feature: IDDBClassDefinitionFeature, availableToMulticlass: boolean, level: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: level,
      availableToMulticlass: availableToMulticlass === false ? null : true,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);
    return this.advancementHelper.getArmorAdvancement({ mods, feature, availableToMulticlass, level });
  }

  _generateArmorAdvancements() {
    for (let i = 0; i <= 20; i++) {
      for (const availableToMulticlass of [true, false]) {
        // multiclass only profs only at level 1
        if (!availableToMulticlass && i > 1) continue;
        if (this.isSubClass && !availableToMulticlass) continue;
        const armorFeatures = this._armorFeatures.filter((f) => f.requiredLevel === i);

        for (const feature of armorFeatures) {
          const advancement = this._generateArmorAdvancement(feature, availableToMulticlass, i);
          if (advancement) this._addFeatureAdvancement(feature, advancement.toObject() as I5eAdvancement);
        }
      }
    }
  }

  _generateWeaponAdvancement(feature: IDDBClassDefinitionFeature, availableToMulticlass: boolean, level: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      availableToMulticlass: availableToMulticlass === false ? null : true,
      exactLevel: level,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);
    return this.advancementHelper.getWeaponAdvancement(mods, feature, availableToMulticlass, level);
  }

  _generateWeaponAdvancements() {
    for (let i = 0; i <= 20; i++) {
      for (const availableToMulticlass of [true, false]) {
        // multiclass only profs only at level 1
        if (!availableToMulticlass && i > 1) continue;
        if (this.isSubClass && !availableToMulticlass) continue;
        const weaponFeatures = this._weaponFeatures.filter((f) => f.requiredLevel === i);

        for (const feature of weaponFeatures) {
          const advancement = this._generateWeaponAdvancement(feature, availableToMulticlass, i);
          if (advancement) this._addFeatureAdvancement(feature, advancement.toObject() as I5eAdvancement);
        }
      }
    }
  }

  _generateWeaponMasteryAdvancement(feature: IDDBClassDefinitionFeature, level: number) {
    const modFilters: IDDBModifiersChosenTypeModifiersOptions = {
      type: "feat",
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: level,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenTypeModifiers(this.ddbData, modFilters);
    return this.advancementHelper.getWeaponMasteryAdvancement(mods, feature, level);
  }

  _generateWeaponMasteryAdvancements() {
    for (let i = 0; i <= 20; i++) {
      const weaponFeatures = this._weaponMasteryFeatures.filter((f) => f.requiredLevel === i);

      for (const feature of weaponFeatures) {
        const advancement = this._generateWeaponMasteryAdvancement(feature, i);
        if (!advancement) continue;
        const base = advancement.toObject() as I5eAdvancement;
        const increases = this._weaponMasteryIncreases(feature, base);
        this._addFeatureAdvancement(feature, base);
        for (const increase of increases) this._addFeatureAdvancement(feature, increase);
      }
    }
  }

  /**
   * The later Weapon Mastery picks, one Trait per level DDB repeats the feature at ("4: Weapon
   * Mastery"), each adding the extra kinds of weapon that level gains, as the dnd5e Barbarian and
   * Fighter model it. The gain is the step in the feature's level scale (Weapons Mastered), else
   * one. A repeat's own DDB picks (a feat named like it) are its picks; picks DDB records only on the
   * base feature are dealt out in order instead: the base Trait keeps its count, each later Trait
   * takes the next ones.
   */
  _weaponMasteryIncreases(feature: IDDBClassDefinitionFeature, base: I5eAdvancement): I5eAdvancement[] {
    const baseName = utils.nameString(feature.name);
    const repeats = this.classFeatures
      .filter((f) => (/^\d+: (.*)$/).exec(utils.nameString(f.name))?.[1]?.trim() === baseName)
      .sort((a, b) => (a.requiredLevel ?? 0) - (b.requiredLevel ?? 0));
    if (repeats.length === 0) return [];

    const scaleValue = (level: number) => (feature.levelScales ?? [])
      .filter((scale) => scale.level <= level && Number.isFinite(Number(scale.fixedValue)))
      .sort((a, b) => b.level - a.level)[0]?.fixedValue;

    const baseConfiguration = base.configuration as I5eAdvTraitConfig;
    const pool = baseConfiguration.choices?.[0]?.pool ?? ["weapon:*"];
    const picks = [...((base.value as { chosen?: string[] } | undefined)?.chosen ?? [])];
    const baseCount = baseConfiguration.choices?.[0]?.count ?? picks.length;
    if (base.value && picks.length > baseCount) {
      (base.value as { chosen?: string[] }).chosen = picks.slice(0, baseCount);
    }
    let remaining = picks.slice(baseCount);

    const increases: I5eAdvancement[] = [];
    for (const repeat of repeats) {
      const level = repeat.requiredLevel ?? 0;
      const before = Number(scaleValue(level - 1));
      const after = Number(scaleValue(level));
      const count = Number.isFinite(before) && Number.isFinite(after) && after > before ? after - before : 1;
      const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);
      const update: I5eAdvancementTrait = {
        name: base.name ?? "Weapon Mastery",
        hint: "Your training with weapons allows you to use the mastery properties of additional weapons.",
        configuration: {
          mode: "mastery",
          allowReplacements: false,
        },
        level,
      };
      advancement.updateSource(update as any);
      // DDB attaches each level's picks to a feat named like the repeat ("4: Weapon Mastery"), found
      // through the repeat's id as the base picks are; without them, use the next base picks
      const repeatAdvancement = this._generateWeaponMasteryAdvancement(repeat, level)?.toObject() as I5eAdvancement | undefined;
      const repeatPicks = ((repeatAdvancement?.value as { chosen?: string[] } | undefined)?.chosen ?? [])
        .filter((pick) => !picks.slice(0, baseCount).includes(pick));
      const chosen = repeatPicks.length > 0 ? repeatPicks : remaining.slice(0, count);
      if (repeatPicks.length === 0) remaining = remaining.slice(count);
      AdvancementHelper.advancementUpdate(advancement, { pool, count, chosen });
      increases.push(advancement.toObject() as I5eAdvancement);
    }
    return increases;
  }

  _generateExpertiseAdvancement(feature: IDDBClassDefinitionFeature, level: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: level,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);
    // the class's own Expertise keeps its pick-two shape whatever DDB ships; a subclass
    // feature sharing a listed name only counts when it carries expertise modifiers
    const expertiseMods = AdvancementHelper.isExpertiseFeature(feature.name) ? null : mods;
    return this.advancementHelper.getExpertiseAdvancement(feature, level, expertiseMods);
  }

  _generateExpertiseAdvancements() {
    for (let i = 0; i <= 20; i++) {
      for (const expertiseFeature of this._expertiseFeatures.filter((f) => f.requiredLevel === i)) {
        const advancement = this._generateExpertiseAdvancement(expertiseFeature, i);
        if (advancement) this._addFeatureAdvancement(expertiseFeature, advancement.toObject() as I5eAdvancement);
      }
    }
  }

  _generateConditionAdvancement(feature: IDDBClassDefinitionFeature, level: number) {
    const modFilters = {
      includeExcludedEffects: true,
      classId: this.ddbClassDefinition.id,
      exactLevel: level,
      useUnfilteredModifiers: true,
      filterOnFeatureIds: [feature.id],
    };
    const mods = DDBModifiers.getChosenClassModifiers(this.ddbData, modFilters);

    return this.advancementHelper.getConditionAdvancement(mods, feature, level);
  }

  _generateConditionAdvancements() {
    for (let i = 0; i <= 20; i++) {
      const conditionAdvancements = this._conditionFeatures.filter((f) => f.requiredLevel === i);
      for (const feature of conditionAdvancements) {
        const advancement = this._generateConditionAdvancement(feature, i);
        if (advancement) this._addFeatureAdvancement(feature, advancement.toObject() as I5eAdvancement);
      }
    }
  }

  /**
   * The identifier dnd5e resolves for a scale value: the configured one, else the slug of its name.
   * System compendium scale values ship with an empty identifier, and dnd5e 6 stores the name as
   * `name` (migrating `title` away), so both spellings are read.
   */
  static scaleValueIdentifier(advancement: I5eAdvancement): string {
    const configured = foundry.utils.getProperty(advancement, "configuration.identifier") as string | undefined;
    if (configured && configured !== "") return configured;
    return utils.referenceNameString(advancement.name ?? advancement.title ?? "");
  }

  async _addFoundryAdvancements() {
    const packIds = this.is2014
      ? SETTINGS.FOUNDRY_COMPENDIUM_MAP["classes"]
      : SETTINGS.FOUNDRY_COMPENDIUM_MAP["classes2024"];
    for (const packId of packIds) {
      const pack = CompendiumHelper.getCompendium(packId, false);
      if (!pack) continue;
      await pack.getIndex();
      const klassMatch = pack.index.find((k) =>
        k.name === this.name
        && foundry.utils.getProperty(k, "type") === "class",
      );
      if (!klassMatch) continue;
      const foundryKlass: I5eClassItem = await pack.getDocument(klassMatch._id) as any;
      const existingIdentifiers = new Set(
        Object.values(this._advancementData).map((ddbA) => DDBBaseClass.scaleValueIdentifier(ddbA)),
      );
      // scales held on a feature's item (Brutal Strike) are not copied back from an older system class
      for (const featureName of Object.keys(DICTIONARY.parsing.featureScaleValues)) {
        existingIdentifiers.add(utils.referenceNameString(featureName));
      }
      for (const identifier of DICTIONARY.parsing.movedFoundryClassScales) existingIdentifiers.add(identifier);
      const scaleAdvancements: I5eAdvancement[] = Object.values(foundry.utils.getProperty(foundryKlass, "_source.system.advancement") as Record<string, I5eAdvancement>).filter((foundryA) => {
        if (foundryA.type !== "ScaleValue") return false;
        return !existingIdentifiers.has(DDBBaseClass.scaleValueIdentifier(foundryA));
      });
      logger.debug(`Adding scale advancements from compendium class ${this.name} in pack ${pack.collection}`, {
        scaleAdvancements,
      });
      this._addAdvancements(scaleAdvancements);
      return;
    }
  }

  async _generateCommonAdvancements() {
    this._generateScaleValueAdvancementsFromFeatures();
    await this._generateFeatureAdvancements();
    this._generateSaveAdvancements();
    this._generateSkillAdvancements();
    this._generateExpertiseAdvancements();
    this._generateLanguageAdvancements();
    this._generateToolAdvancements();
    this._generateArmorAdvancements();
    this._generateWeaponAdvancements();
    this._generateWeaponMasteryAdvancements();
    // FUTURE: Equipment? (for backgrounds), needs better handling in Foundry
    this._generateSkillOrLanguageAdvancements();
    this._generateConditionAdvancements();
    this._generateSpellCastingProgression();
    this._generateScaleValueSpellAdvancements();
  }

  abstract _fixes() : Promise<void>;

  /**
   * Whether DDB offers a feature's fighting styles as its own class options (the Warlord Paragon's
   * four "Fighting Style: X" documents) rather than as a fighting style feat. A 2024 core class
   * picks a feat (a type 6 choice); the Paladin, Ranger, Magus and some World of Warcraft classes
   * first choose between the feat and their own warrior feature (a type 3 choice whose options
   * include "Fighting Style feat"), and the type 6 row is missing when that warrior feature was
   * picked. So only a type 3 choice whose options name no fighting style feat keeps the
   * option-document ItemChoice the class choices built instead of the feat pool. The rows read are
   * the ones that pool is built from (no fixed-grant `defaultSubtypes`), and options that do not
   * resolve against DDB's choice definitions are no evidence either way.
   */
  static isClassOptionFightingStyle(choices: Partial<IDDBChoices> | undefined, featureId: number): boolean {
    const own = (choices?.class ?? []).filter((choice) => choice.componentId === featureId);
    if (own.some((choice) => choice.type === 6)) return false;
    const offered = own
      .filter((choice) => choice.type === 3
        && (choice.optionIds?.length ?? 0) > 0
        && (!choice.defaultSubtypes || choice.defaultSubtypes.length === 0))
      .flatMap((choice) => {
        const definition = (choices?.choiceDefinitions ?? []).find((def) => def.id === `${choice.componentTypeId}-${choice.type}`);
        return (definition?.options ?? []).filter((option) => choice.optionIds.includes(option.id));
      });
    if (offered.length === 0) return false;
    return !offered.some((option) => (/fighting style feat/i).test(option.label ?? ""));
  }

  async _fightingStyleAdvancement2024() {
    const FIGHTING_STYLE_FEATURES = [
      "Fighting Style",
      "Additional Fighting Style",
    ];
    const features = this.classFeatures.filter((f) => FIGHTING_STYLE_FEATURES.includes(f.name));
    if (features.length === 0) return;

    const featsCompendium = this._compendiums.feats;
    const featuresCompendium = this._compendiums.features;

    for (const feature of features) {
      const owned = this.ownedFeatureAdvancements.get(this._advancementOwnerFeature(feature).id);
      let advancement = owned?.advancements.find((a) => a.type === "ItemChoice" && a.name === feature.name);
      // a feature offering its own styles keeps the option pool the class choices built; when none
      // was built (its option documents are not in the compendium) it still gets the feat pool
      if (advancement && DDBBaseClass.isClassOptionFightingStyle(this.ddbData?.character?.choices, feature.id)) continue;
      if (!advancement) {
        const created = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemChoiceAdvancement);
        const update: I5eAdvancementItemChoice = {
          name: feature.name,
          hint: feature.snippet ?? feature.description ?? "",
          configuration: {
            choices: this.configChoices[feature.name] ?? {},
            restriction: {
              type: "class",
              subtype: "fightingStyle",
            },
            type: "feat",
            allowDrops: true,
          },
          icon: "icons/magic/symbols/cog-orange-red.webp",
        };
        created.updateSource(update as any);
        advancement = created.toObject() as I5eAdvancement;
        this._addFeatureAdvancement(feature, advancement);
      }

      if (!featsCompendium || !featuresCompendium) {
        logger.warn(`Unable to find feats or features compendium for ${this.name} fighting style advancement generation`);
        continue;
      }

      const advConfig = advancement.configuration as I5eAdvItemChoiceConfig;
      const flags = {
        "flags.ddbimporter.is2014": this.is2014,
        "flags.ddbimporter.is2024": this.is2024,
        "system.type.subtype": "fightingStyle",
      };
      const feats = featsCompendium.index.filter((i) => {
        return Object.entries(flags).every(([key, value]) => {
          return foundry.utils.getProperty(i, key) === value;
        });
      }).map((i) => i.uuid);
      const advPool = feats.map((f) => {
        return { uuid: f };
      });
      // the generic class-option pool built for this feature holds the class's own non-feat options
      // (Blessed, Druidic, Mystic or Void Warrior); keep them beside the feats, dropping only DDB's
      // "Fighting Style feat" wrapper. A class option can share a fighting style feat's name and still
      // be its own pick (the Demon Hunter's Void Warrior casts from its own list), so names are not
      // deduplicated.
      const keptNames: string[] = [];
      for (const entry of advConfig.pool ?? []) {
        const match = featuresCompendium.index.find((i) => i.uuid === entry.uuid);
        if (!match || (/fighting style feat/i).test(match.name ?? "")) continue;
        if (!advPool.some((p) => p.uuid === entry.uuid)) advPool.push({ uuid: entry.uuid });
        keptNames.push(match.name ?? "");
      }
      advConfig.pool = advPool;
      (advConfig.restriction ??= {}).subtype = "fightingStyle";

      // the choice is made at the level the class gains the feature (Fighter 1, Paladin and Ranger 2)
      const defaultLevel = feature.name === "Additional Fighting Style" ? 7 : 1;
      const lowestLevel = feature.requiredLevel || defaultLevel;
      const description = feature.description ?? feature.snippet ?? "";
      const advancementTitle = advancement.name ?? "";
      this.configChoices[advancementTitle] ??= { [lowestLevel]: { count: 1, replacement: true } };
      advConfig.choices = AdvancementHelper.getChoiceReplacements(description, lowestLevel, this.configChoices[advancementTitle]);

      const baseName = DDBDataUtils.baseClassName(this.data.name);
      const special = baseName === "Paladin"
        ? "Blessed Warrior"
        : baseName === "Ranger" ? "Druidic Warrior" : null;
      // fallback when the class-option pool did not hold the warrior option: the class's own copy,
      // never another class's (the WoW Death Knight, Demon Hunter and Hunter route to Paladin and
      // Ranger here and carry their own Blessed / Druidic Warrior)
      if (special && !keptNames.some((name) => name.includes(special))) {
        const specialMatch = featuresCompendium.index.find((c) =>
          (c.name ?? "").includes(special)
          && foundry.utils.getProperty(c, "flags.ddbimporter.is2024") === true
          && foundry.utils.getProperty(c, "flags.ddbimporter.classId") === this.ddbParentClassDefinition.id,
        );
        if (specialMatch && !advPool.some((p) => p.uuid === specialMatch.uuid)) {
          advPool.push({ uuid: specialMatch.uuid });
        }
      }
    }
  }

  async _fightingStyleAdvancement() {
    if (this.is2024) {
      await this._fightingStyleAdvancement2024();
    }

    // TODO: come back to 2014
  }

  static CLASS_HANDLER_OPTIONS: IDDBItemImporterBuildHandlerOptions = {
    filterDuplicates: false,
    deleteBeforeUpdate: false,
    useCompendiumFolders: true,
    notifier: null,
    matchFlags: ["definitionId", "is2014"],
    recursive: false,
  };

  _buildPendingClassDocument() {
    const data: I5eClassItem = foundry.utils.deepClone(this.data) as I5eClassItem;
    const advancementData = data.system.advancement ?? {};
    for (const [id, advancement] of Object.entries(advancementData)) {
      delete (advancement as any).value;
      advancementData[id] = advancement;
    }
    if (data.system.levels) data.system.levels = 1;
    if (data.system.hd) data.system.hd.spent = 0;
    const versionStub = this.data.system.source?.rules ?? (this.is2014 ? "2014" : "2024");
    return {
      data,
      isSubClass: this.isSubClass,
      className: this.className,
      name: this.name,
      versionStub,
      featureAdvancements: this._featureAdvancementPatches(),
    };
  }

  async _addToCompendium() {
    if (!this.addToCompendium) return;
    if (!this.compendiumImportTypes.some((t) => ["classes", "subclasses"].includes(t))) return;

    // only add full level 20 classes
    if (this.ddbClass.level !== 20) return;

    const prepared = this._buildPendingClassDocument();

    if (this.collectOnly) {
      this.pendingClassDocument = prepared;
      return;
    }

    const updateFeatures = this.updateCompendiumItems
      ?? utils.getSetting<boolean>("character-update-policy-update-add-features-to-compendiums");

    const type = this.isSubClass ? "subclass" : "class";
    const featureCompendiumFolders = new DDBCompendiumFolders(type);
    await featureCompendiumFolders.loadCompendium(type);

    if (this.isSubClass) {
      await featureCompendiumFolders.createSubClassFeatureFolder(prepared.name, prepared.className, prepared.versionStub, prepared.data.flags?.ddbimporter?.classDefinitionId);
    } else {
      await featureCompendiumFolders.createClassFeatureFolder(prepared.name, prepared.versionStub, prepared.data.flags?.ddbimporter?.classDefinitionId);
    }

    const handler = await DDBItemImporter.buildHandler(type, [prepared.data], updateFeatures, DDBBaseClass.CLASS_HANDLER_OPTIONS);
    await handler.buildIndex();
    await FeatureAdvancements.write(prepared.featureAdvancements ?? []);
  }

  static async writePendingClassDocuments(
    pending: { classes: IDBClassPendingClassDocument[]; subclasses: IDBClassPendingClassDocument[] },
    updateFeatures: boolean,
  ) {
    if (pending.classes.length > 0) {
      const folders = new DDBCompendiumFolders("class");
      await folders.loadCompendium("class");
      const seen = new Set<string>();
      for (const entry of pending.classes) {
        const classId = entry.data.flags?.ddbimporter?.classDefinitionId;
        const key = `${entry.name}|${entry.versionStub}|${classId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        await folders.createClassFeatureFolder(entry.name, entry.versionStub, classId);
      }
      const docs = pending.classes.map((e) => e.data);
      logger.info(`Importing ${docs.length} class documents!`);
      const handler = await DDBItemImporter.buildHandler("class", docs, updateFeatures, DDBBaseClass.CLASS_HANDLER_OPTIONS);
      await handler.buildIndex();
    }

    if (pending.subclasses.length > 0) {
      const folders = new DDBCompendiumFolders("subclass");
      await folders.loadCompendium("subclass");
      const seen = new Set<string>();
      for (const entry of pending.subclasses) {
        const classId = entry.data.flags?.ddbimporter?.classDefinitionId;
        const key = `${entry.name}|${entry.className}|${entry.versionStub}|${classId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        await folders.createSubClassFeatureFolder(entry.name, entry.className, entry.versionStub, classId);
      }
      const docs = pending.subclasses.map((e) => e.data);
      logger.info(`Importing ${docs.length} subclass documents!`);
      const handler = await DDBItemImporter.buildHandler("subclass", docs, updateFeatures, DDBBaseClass.CLASS_HANDLER_OPTIONS);
      await handler.buildIndex();
    }

    await FeatureAdvancements.write(
      [...pending.classes, ...pending.subclasses].flatMap((entry) => entry.featureAdvancements ?? []),
    );
  }

  abstract generateFromCharacter(character: I5ePCData): Promise<void>;

}
