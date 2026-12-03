

import { utils, logger, CompendiumHelper, DDBSources, SystemHelpers } from "../../lib/_module";

// Import parsing functions
import { getSpellCastingAbility, hasSpellCastingAbility, convertSpellCastingAbilityId } from "./ability";
import DDBSpell from "./DDBSpell";
import SpellDataUtils, { IDDBSpellLookup } from "./SpellDataUtils";
import { DICTIONARY } from "../../config/_module";
import { DDBDataUtils, SpeciesLineage } from "../lib/_module";
import type DDBCharacter from "../DDBCharacter";

type ISpellFactorySpellHolder = IDDBSourceCategorized<I5eSpellItem[]>;

interface IHandleGrantedSpellsFlags {
  forceCopy?: boolean;
  // what the granting feature's text says about slot casting (null: no text to read)
  slotCasting?: boolean | null;
  flags?: {
    lookup?: TParseSpellLookup;
  };
}

const SPELL_COMPENDIUM_INDEX_FIELDS = ["name", "flags.ddbimporter.definitionId"] as const;

interface ISpellCompendiumIndexEntry {
  name: string;
  uuid: string;
  flags?: {
    ddbimporter?: {
      definitionId?: number;
    };
  };
}

/**
 * The 2024 Healer feat rerolls 1s on any die rolled to restore hit points, "with a spell or with
 * Battle Medic". dnd5e 6 has no rule-change type that can add a die modifier at roll time (only
 * `dnd5e.bonus` reaches healing rolls), so the reroll is baked onto the healing parts of the
 * character's spells at parse time instead.
 */
export function hasHealingReroll(ddb: IDDBData): boolean {
  return (ddb.character.feats ?? []).some((feat) =>
    feat.definition?.name === "Healer"
    && (feat.definition.sources ?? []).some((source) => DDBSources.is2024Source(source)),
  );
}

export default class CharacterSpellFactory {

  // dnd5e die-modifier suffix: "1d8" -> "1d8r1", rerolling a 1 once
  static HEALING_REROLL_MODIFIERS = ["r1"];

  // Elemental Adept treats a 1 on a damage die as a 2: "8d6" -> "8d6min2"
  static ELEMENTAL_ADEPT_MODIFIERS = ["min2"];

  processed: I5eSpellItem[] = [];

  spellCounts: Record<string, number> = {};

  _generated: ISpellFactorySpellHolder = {
    class: [],
    feat: [],
    race: [],
    background: [],
    item: [],
  };

  _granted: ISpellFactorySpellHolder = {
    class: [],
    feat: [],
    race: [],
    background: [],
    item: [],
  };

  ddb: IDDBData;
  ddbCharacter: DDBCharacter;
  proficiencyModifier: number;
  healingReroll: boolean;
  elementalAdeptTypes: string[];
  levelSlots: boolean;
  pactSlots: boolean;
  hasSlots: boolean;
  generateSummons: boolean;
  character: I5ePCData;
  characterAbilities: I5eAbilities | undefined;
  slots: I5eSpellSlots;

  constructor(ddbCharacter: DDBCharacter) {
    this.ddbCharacter = ddbCharacter;
    if (!ddbCharacter.source) {
      throw new Error("CharacterSpellFactory requires a DDBCharacter with loaded source data");
    }
    this.ddb = ddbCharacter.source.ddb;
    this.character = ddbCharacter.raw.character;
    this.proficiencyModifier = this.character.flags?.ddbimporter?.dndbeyond?.profBonus ?? 0;
    this.characterAbilities = this.character.flags?.ddbimporter?.dndbeyond?.effectAbilities ?? undefined;
    // AC5e applies the Healer reroll at roll time, so only one of the two channels should activate
    // (the Healer enricher's ac5eOnly effect covers the AC5e case).
    this.healingReroll = hasHealingReroll(this.ddb) && !SystemHelpers.effectModules().ac5eInstalled;
    // likewise the Elemental Adept enricher's ac5eOnly effect covers the AC5e case
    this.elementalAdeptTypes = SystemHelpers.effectModules().ac5eInstalled
      ? []
      : DDBDataUtils.getElementalAdeptTypes(this.ddb);
    this.slots = foundry.utils.getProperty(this.character, "system.spells") as I5eSpellSlots;
    this.levelSlots = utils.arrayRange(9, 1, 1).some((i) => {
      const slot = this.slots[`spell${i}` as keyof I5eSpellSlots];
      return slot && Number(slot.max) !== 0;
    });
    this.pactSlots = Boolean(this.slots.pact?.max && parseInt(String(this.slots.pact.max)) > 0);
    this.hasSlots = this.levelSlots || this.pactSlots;
    this.generateSummons = ddbCharacter.enableSummons;
  }

  _getAbilityModifier(spellCastingAbility: T5eAbility): number {
    const abilityValue = this.characterAbilities?.[spellCastingAbility]?.value;
    if (abilityValue === undefined) {
      logger.warn(`Unable to determine ability score for ${spellCastingAbility}, assuming modifier of 0`);
      return 0;
    }
    return utils.calculateModifier(abilityValue);
  }

  /**
   * dnd5e 6 `system.sourceItem` (`type:identifier`) for a spell granted by a feature document the
   * importer builds: species traits and feats are `feat` items and backgrounds `background` items,
   * each carrying the identifier DDBFeatureMixin stamps from its DDB name. dnd5e resolves it through
   * `Actor#identifiedItems` for the sheet's source subtitle and `SpellData#classIdentifier`.
   */
  static featureSourceItem(documentType: "feat" | "background", name: string): string {
    return `${documentType}:${DDBDataUtils.featureIdentifier(name)}`;
  }

  /**
   * The `system.sourceItem` of a spell a racial trait or feat grants, read from the document built for
   * it (features build before spells) rather than its DDB name. A trait merged with its one option
   * takes the option's identifier ("Cantrip: Prestidigitation" is `cantrip-prestidigitation`), and a
   * feat whose parent is dropped (IGNORED_PARENT_CHOICE_FEATURES, Dark Bargain) leaves only its picked
   * option. Without a built document the name form stands.
   */
  builtFeatureSourceItem(featType: "race" | "feat", lookup: IDDBSpellLookup): string {
    const documents = (this.ddbCharacter?._characterFeatureFactory?.processed.features ?? []).filter((feature) =>
      feature.type === "feat"
      && feature.system.type?.value === featType
      && String(feature.flags.ddbimporter?.id) === String(lookup.id),
    );
    const parents = documents.filter((feature) => !feature.flags.ddbimporter?.isChoice);
    const source = parents.length > 0 ? parents[0] : documents.length === 1 ? documents[0] : undefined;
    const identifier = source?.system.identifier;
    return identifier ? `feat:${identifier}` : CharacterSpellFactory.featureSourceItem("feat", lookup.name);
  }

  /**
   * Stamps the spellcasting ability DDB records on a feat, species or background spell onto the item.
   * Such a spell has no class to take an ability from, so with `system.ability` empty dnd5e casts it
   * with the actor's main spellcasting ability (a Charisma Fey Touched on a wizard would use Int).
   * Spells DDB sends without an ability are left to that fallback rather than guessed.
   */
  static applyGrantedSpellAbility(parsedSpell: I5eSpellItem, spell: IDDBSpellEntry) {
    if (!hasSpellCastingAbility(spell.spellCastingAbilityId)) return;
    parsedSpell.system.ability = convertSpellCastingAbilityId(spell.spellCastingAbilityId);
  }

  static getDDBSpellLookup(ddb: IDDBData, type: string, id: number | null): IDDBSpellLookup | undefined {
    return SpellDataUtils.getDDBSpellLookup(ddb, type, id);
  }

  getLookup(type: string, id: number | null) {
    return CharacterSpellFactory.getDDBSpellLookup(this.ddb, type, id);
  }

  /** Class features whose picks are spellbook spells the wizard always has prepared. */
  static MASTERED_SPELL_FEATURES = ["Spell Mastery", "Signature Spells"];

  /**
   * Spell definition ids picked for Spell Mastery / Signature Spells through the features'
   * "Choose a Spell" choices (the option id is the spell definition id).
   */
  static masteredSpellChoiceIds(ddb: IDDBData): Set<number> {
    const featureIds = new Set<number>();
    for (const klass of ddb.character?.classes ?? []) {
      for (const feature of klass.classFeatures ?? []) {
        if (CharacterSpellFactory.MASTERED_SPELL_FEATURES.includes(utils.nameString(feature.definition?.name ?? ""))) {
          featureIds.add(feature.definition.id);
        }
      }
    }
    const ids = new Set<number>();
    if (featureIds.size === 0) return ids;
    for (const choice of ddb.character?.choices?.class ?? []) {
      if (featureIds.has(choice.componentId) && typeof choice.optionValue === "number") ids.add(choice.optionValue);
    }
    return ids;
  }

  /**
   * A wizard's Spell Mastery or Signature Spells pick. DDB flags the pick on the class spell
   * list entry, or only records the choice on the feature; both are read. The pick is always
   * prepared and keeps its slot casting for higher levels; the free cast is the feature's
   * cast activity (wizard/_MasteredSpells).
   */
  static isMasteredSpell(spell: IDDBSpellEntry, choiceIds: Set<number>): boolean {
    if (spell.baseLevelAtWill === true || spell.isSignatureSpell === true || spell.atWillLimitedUseLevel !== null) return true;
    return spell.definition?.id !== undefined && choiceIds.has(spell.definition.id);
  }

  /**
   * DDB moves a Spell Mastery / Signature Spells pick off the wizard's spell list and hangs it on
   * the feature as a slot-less copy (with a 1/SR limited use for a signature spell). That copy
   * is the only one in the payload, so it is parsed as the always-prepared spellbook spell
   * instead: slot casting for higher levels, no uses.
   */
  static asMasteredSpellbookSpell(spell: IDDBSpellEntry): IDDBSpellEntry {
    return {
      ...spell,
      usesSpellSlot: true,
      alwaysPrepared: true,
      limitedUse: null,
    };
  }

  /**
   * A feature listed in FEATURE_SPELLS_FORCE_PREPARED (Share the Burden) arrives from DDB with only its
   * slot-less casting of an always-prepared spell. The enricher provides that casting, so the entry is
   * turned into the always-prepared copy that spends slots, which the ignore check then keeps.
   */
  static asForcedPreparedFeatureSpell(featureName: string | undefined, spell: IDDBSpellEntry): IDDBSpellEntry {
    if (!featureName || !DICTIONARY.parsing.featureSpellsForcePrepared.includes(utils.nameString(featureName))) return spell;
    if (spell.usesSpellSlot && !spell.limitedUse) return spell;
    return { ...spell, usesSpellSlot: true, alwaysPrepared: true, limitedUse: null };
  }

  /**
   * A spell DDB attaches to a class feature listed in FEATURE_SPELLS_IGNORE is the feature's own
   * casting (no spell slot, or a limited use) and is provided by the feature's enricher as a cast
   * activity instead. FEATURE_LEVELED_SPELLS_IGNORE does the same for leveled spells only. Features such as Wondrous Alteration or Faithful Steed also ship a plain
   * always-prepared copy that spends a slot; that copy is the spellbook entry and is kept.
   */
  static isIgnoredFeatureSpell(featureName: string | undefined, spell: IDDBSpellEntry): boolean {
    if (!featureName) return false;
    const name = utils.nameString(featureName);
    const leveledOnly = DICTIONARY.parsing.featureLeveledSpellsIgnore.includes(name);
    if (!leveledOnly && !DICTIONARY.parsing.featureSpellsIgnore.includes(name)) return false;
    // a FEATURE_LEVELED_SPELLS_IGNORE feature keeps the cantrips it grants in the spellbook
    if (leveledOnly && (spell.definition?.level ?? 0) === 0) return false;
    return !spell.usesSpellSlot || Boolean(spell.limitedUse);
  }

  /**
   * A DDB class spell entry as the spell parse sees it: the class feature that grants it (absent
   * when the feature is not on the character) and the entry after the Spell Mastery / Signature
   * Spells and FEATURE_SPELLS_FORCE_PREPARED rewrites.
   */
  static resolveSpecialClassSpell(ddb: IDDBData, rawSpell: IDDBSpellEntry, masteredIds: Set<number>): {
    classInfo: IDDBSpellLookup | undefined;
    spell: IDDBSpellEntry;
  } {
    const featureId = DDBDataUtils.determineActualFeatureId(ddb, rawSpell.componentId);
    const classInfo = CharacterSpellFactory.getDDBSpellLookup(ddb, "classFeature", featureId);
    const mastered = classInfo !== undefined
      && CharacterSpellFactory.MASTERED_SPELL_FEATURES.includes(utils.nameString(classInfo.name))
      && CharacterSpellFactory.isMasteredSpell(rawSpell, masteredIds);
    const unforcedSpell = mastered ? CharacterSpellFactory.asMasteredSpellbookSpell(rawSpell) : rawSpell;
    return { classInfo, spell: CharacterSpellFactory.asForcedPreparedFeatureSpell(classInfo?.name, unforcedSpell) };
  }

  /**
   * Whether the spell parse leaves a resolved class spell out because the class feature granting it
   * casts it through a cast activity (FEATURE_SPELLS_IGNORE, FEATURE_LEVELED_SPELLS_IGNORE,
   * IGNORE_SPELLS_GRANTED_BY_CLASS_FEATURES).
   */
  static isFeatureCastClassSpell(classInfo: IDDBSpellLookup, spell: IDDBSpellEntry): boolean {
    if (CharacterSpellFactory.isIgnoredFeatureSpell(classInfo.name, spell)) return true;
    const featureName = classInfo.data?.definition?.name ?? classInfo.data?.name;
    return Boolean(featureName && DICTIONARY.parsing.ignoreSpellsGrantedByClassFeatures.includes(featureName));
  }

  /** The feat granting a DDB feat spell entry, by name, when DDB's option id resolves to one. */
  static featSpellFeatName(ddb: IDDBData, spell: IDDBSpellEntry): string | undefined {
    const featInfo = CharacterSpellFactory.getDDBSpellLookup(ddb, "feat", spell.componentId);
    return featInfo?.data?.definition?.name ?? featInfo?.data?.name;
  }

  /**
   * The DDB spell entries the spell parse leaves out because a class feature or feat casts them
   * through a cast activity, one per spell definition. The cast links the spells compendium's copy
   * by name, so the import checks these are there before the features are parsed
   * (parser/character/featureSpells.ts).
   */
  static featureCastSpellEntries(ddb: IDDBData): IDDBFeatureCastSpell[] {
    const masteredIds = CharacterSpellFactory.masteredSpellChoiceIds(ddb);
    const found = new Map<number, IDDBFeatureCastSpell>();
    const add = (entry: IDDBSpellEntry, featureName: string) => {
      const id = entry.definition?.id;
      if (id !== undefined && !found.has(id)) found.set(id, { entry, featureName });
    };
    for (const rawSpell of ddb.character.spells.class ?? []) {
      if (!rawSpell.definition) continue;
      const { classInfo, spell } = CharacterSpellFactory.resolveSpecialClassSpell(ddb, rawSpell, masteredIds);
      if (classInfo && CharacterSpellFactory.isFeatureCastClassSpell(classInfo, spell)) add(rawSpell, classInfo.name);
    }
    for (const spell of ddb.character.spells.feat ?? []) {
      if (!spell.definition) continue;
      const featName = CharacterSpellFactory.featSpellFeatName(ddb, spell);
      if (featName && DICTIONARY.parsing.ignoreSpellsGrantedByFeats.includes(featName)) add(spell, featName);
    }
    return [...found.values()];
  }

  /**
   * On a character import, a feature-cast spell whose cast activity found no compendium spell (none
   * in the feature's ruleset, or none at all) keeps DDB's copy rather than leave the character
   * without it, and is recorded for the import's warning. Returns whether the copy is kept. Casts
   * built later, in the actions parse, are not known yet, so their spells are dropped as before.
   */
  keepFeatureCastSpell(spell: IDDBSpellEntry, featureName: string): boolean {
    if (!this.ddbCharacter.ensureFeatureSpellsInCompendium) return false;
    if (!this.ddbCharacter.featureCastFailed(spell.definition.name)) return false;
    this.ddbCharacter.keptFeatureCastSpells.push({ entry: spell, featureName });
    return true;
  }

  _masteredSpellChoiceIds: Set<number> | null = null;

  get masteredSpellChoiceIds(): Set<number> {
    this._masteredSpellChoiceIds ??= CharacterSpellFactory.masteredSpellChoiceIds(this.ddb);
    return this._masteredSpellChoiceIds;
  }

  _getSpellCount(name: string) {
    if (!this.spellCounts[name]) {
      this.spellCounts[name] = 0;
    }
    return ++this.spellCounts[name];
  }

  async _processClassSpell({
    classInfo,
    is2014Class,
    playerClass,
    spell,
    spellCastingAbility,
    abilityModifier,
    unPreparedCantrip = null,
  }: {
    classInfo: IDDBClass;
    is2014Class: boolean;
    playerClass: IDDBClassSpell;
    spell: IDDBSpellEntry;
    spellCastingAbility: string;
    abilityModifier: number;
    unPreparedCantrip?: boolean | null;
  }) {
    if (CharacterSpellFactory.isMasteredSpell(spell, this.masteredSpellChoiceIds)) {
      spell.alwaysPrepared = true;
      spell.usesSpellSlot = true;
    }

    // add some data for the parsing of the spells into the data structure
    const flagData: IParseSpellFlagData = {
      ddbimporter: {
        dndbeyond: {
          lookup: "classSpell",
          class: classInfo.definition.name,
          is2014Class,
          level: classInfo.level,
          characterClassId: playerClass.characterClassId,
          spellLevel: spell.definition.level,
          // spellSlots: character.system.spells,
          ability: spellCastingAbility,
          mod: abilityModifier,
          dc: 8 + this.proficiencyModifier + abilityModifier,
          overrideDC: false,
          id: spell.id ?? undefined,
          entityTypeId: spell.entityTypeId ?? undefined,
          usesSpellSlot: spell.usesSpellSlot,
          forceMaterial: classInfo.definition.name === "Artificer",
          homebrew: spell.definition.isHomebrew,
          unPreparedCantrip,
          alwaysPrepared: spell.alwaysPrepared,
        },
      },
      "spell-class-filter-for-5e": {
        parentClass: classInfo.definition.name.toLowerCase(),
      },
      "tidy5e-sheet": {
        parentClass: classInfo.definition.name.toLowerCase(),
      },
      // "spellbook-assistant-manager": {
      //   class: classInfo.definition.name.toLowerCase(),
      // }
    };

    // Check for duplicate spells, normally domain ones
    // We will import spells from a different class that are the same though
    // as they may come from with different spell casting mods
    const parsedSpell = await DDBSpell.parseSpell(spell, this.character, {
      ddbData: this.ddb,
      namePostfix: `${this._getSpellCount(spell.definition.name)}`,
      generateSummons: this.generateSummons,
      unPreparedCantrip,
      flagData,
    });
    foundry.utils.setProperty(parsedSpell, "system.sourceItem", `class:${DDBDataUtils.classIdentifierName(classInfo.definition.name)}`);
    const duplicateSpell = this._generated.class.findIndex(
      (existingSpell) => {
        const existingName = (existingSpell.flags.ddbimporter?.originalName ?? existingSpell.name);
        const parsedName = (parsedSpell.flags.ddbimporter?.originalName ?? parsedSpell.name);
        // some spells come from different classes but end up having the same ddb id
        const classIdMatch = classInfo.definition.name === existingSpell.flags.ddbimporter?.dndbeyond.class;
        const spellIdMatch = spell.id === existingSpell.flags.ddbimporter?.dndbeyond.id;
        const legacyMatch = (parsedSpell.flags.ddbimporter?.is2014 ?? true) === (existingSpell.flags.ddbimporter?.is2014 ?? true)
          || (parsedSpell.flags.ddbimporter?.is2024 ?? false) === (existingSpell.flags.ddbimporter?.is2024 ?? false);
        return existingName === parsedName && (classIdMatch || spellIdMatch) && legacyMatch;
      });
    const duplicateItem = this._generated.class[duplicateSpell];
    if (!duplicateItem) {
      this._generated.class.push(parsedSpell);
    } else if (spell.alwaysPrepared || parsedSpell.system.method === "always"
      || (spell.alwaysPrepared === duplicateItem.flags.ddbimporter?.dndbeyond.alwaysPrepared
        && parsedSpell.system.method === duplicateItem.system.method
        && parsedSpell.system.prepared === CONFIG.DND5E.spellPreparationStates.always.value
        && duplicateItem.system.prepared === CONFIG.DND5E.spellPreparationStates.unprepared.value)) {
      // if our new spell is always known we overwrite!
      // it's probably domain
      this._generated.class[duplicateSpell] = parsedSpell;
    } else {
      // we'll emit a console message if it doesn't match this case for future debugging
      logger.info(`Duplicate Spell ${spell.definition.name} detected in class ${classInfo.definition.name}.`);
    }
  }

  /**
   * Keeps the spells whose source book is in one of the character's active source categories.
   * DDB sends homebrew spell definitions with no sources, so they could never match a category;
   * DDB only lists them on the class when the character has homebrew content enabled, so they are
   * kept whenever that preference is on.
   */
  filterSpellsByAllowedCategories(spells: IDDBSpellEntry[]) {
    const useHomebrew = this.ddb.character.preferences?.useHomebrewContent ?? false;
    return spells.filter((s) => {
      if (s.definition.isHomebrew && useHomebrew) return true;
      const sourceIds = (s.definition.sources ?? []).map((sm) => sm.sourceId);
      const hasActiveCategory = CONFIG.DDB.sources.some((ddbSource) =>
        sourceIds.includes(ddbSource.id)
        && this.ddb.character.activeSourceCategories.includes(ddbSource.sourceCategoryId),
      );
      return hasActiveCategory;
    });
  }

  removeSpellsBySourceCategoryIds(spells: IDDBSpellEntry[], ids: number[] = []) {
    return spells.filter((s) => {
      const sourceIds = (s.definition.sources ?? []).map((sm) => sm.sourceId);
      const isInRestrictedCategory = CONFIG.DDB.sources.some((ddbSource) =>
        sourceIds.includes(ddbSource.id)
        && ids.includes(ddbSource.sourceCategoryId),
      );
      return !isInRestrictedCategory;
    });
  }

  async generateClassSpells() {
    for (const playerClass of this.ddb.character.classSpells) {
      const classInfo = this.ddb.character.classes.find((cls) => cls.id === playerClass.characterClassId);
      if (!classInfo) {
        logger.warn(`Unable to find class with id ${playerClass.characterClassId} for class spell parsing`);
        continue;
      }
      const spellCastingAbility = getSpellCastingAbility(classInfo);
      const abilityModifier = this._getAbilityModifier(spellCastingAbility);

      const is2014Class = DDBSources.homebrewIs2014(classInfo.definition)
        ?? (classInfo.definition.sources ?? []).some((s) => Number.isInteger(s.sourceId) && s.sourceId < 145);
      // DDB flags the chosen spells of these classes countsAsKnownSpell, never prepared
      if (DDBDataUtils.knownColumnIsPrepared(classInfo.definition.spellRules, is2014Class)) {
        playerClass.spells = playerClass.spells.map((spell) => {
          if (!spell.alwaysPrepared && spell.countsAsKnownSpell) spell.prepared = true;
          return spell;
        });
      }
      logger.debug("Spell parsing, class info", classInfo);

      const rawSpells = [
        ...playerClass.spells,
        ...(playerClass.alwaysPreparedSpells ?? []),
      ];
      if (utils.getSetting<boolean>("character-update-policy-import-full-spell-list")) {
        const knownSpells = playerClass.alwaysKnownSpells ?? [];
        const filteredAlwaysKnownSpells = utils.getSetting<boolean>("character-update-policy-use-active-sources")
          ? this.filterSpellsByAllowedCategories(knownSpells)
          : knownSpells;
        rawSpells.push(...filteredAlwaysKnownSpells);
      }

      const removeIds = [];

      if (utils.getSetting<boolean>("character-update-policy-remove-2024")) {
        removeIds.push(24);
      }

      if (utils.getSetting<boolean>("character-update-policy-remove-legacy")) {
        removeIds.push(23, 26);
      }

      const targetSpells: IDDBSpellEntry[] = removeIds.length > 0
        ? this.removeSpellsBySourceCategoryIds(rawSpells, removeIds)
        : rawSpells;

      for (const spell of targetSpells) {
        if (!spell.definition) continue;
        await this._processClassSpell({
          classInfo,
          is2014Class,
          playerClass,
          spell,
          spellCastingAbility,
          abilityModifier,
        });
      }
    }
  }

  async generateUnpreparedCantrips() {
    for (const playerClass of this.ddb.character.classSpells) {
      if (!playerClass.cantrips) continue;
      if (playerClass.cantrips.length === 0) continue;
      if (!utils.getSetting<boolean>("character-update-policy-import-all-cantrips")) continue;

      const classInfo = this.ddb.character.classes.find((cls) => cls.id === playerClass.characterClassId);
      if (!classInfo) {
        logger.warn(`Unable to find class with id ${playerClass.characterClassId} for cantrip parsing`);
        continue;
      }
      const spellCastingAbility = getSpellCastingAbility(classInfo);
      const abilityModifier = this._getAbilityModifier(spellCastingAbility);

      const is2014Class = DDBSources.homebrewIs2014(classInfo.definition)
        ?? (classInfo.definition.sources ?? []).some((s) => Number.isInteger(s.sourceId) && s.sourceId < 145);
      // DDB flags the chosen spells of these classes countsAsKnownSpell, never prepared
      if (DDBDataUtils.knownColumnIsPrepared(classInfo.definition.spellRules, is2014Class)) {
        playerClass.spells = playerClass.spells.map((spell) => {
          if (!spell.alwaysPrepared && spell.countsAsKnownSpell) spell.prepared = true;
          return spell;
        });
      }
      logger.debug("Spell parsing, class info", classInfo);

      const allCantrips = (playerClass.cantrips ?? []).map((cantrip) => {
        cantrip.unPreparedCantrip = true;
        return cantrip;
      });

      const filteredCantrips = utils.getSetting<boolean>("character-update-policy-use-active-sources")
        ? this.filterSpellsByAllowedCategories(allCantrips)
        : allCantrips;

      const removeIds = [];

      if (utils.getSetting<boolean>("character-update-policy-remove-2024")) {
        removeIds.push(24);
      }

      if (utils.getSetting<boolean>("character-update-policy-remove-legacy")) {
        removeIds.push(23, 26);
      }

      const targetSpells = removeIds.length > 0
        ? this.removeSpellsBySourceCategoryIds(filteredCantrips, removeIds)
        : filteredCantrips;

      for (const spell of targetSpells) {
        if (!spell.definition) continue;
        await this._processClassSpell({
          classInfo,
          is2014Class,
          playerClass,
          spell,
          spellCastingAbility,
          abilityModifier,
          unPreparedCantrip: spell.unPreparedCantrip ?? null,
        });
      }
    }
  }


  async generateSpecialClassSpells() {
    for (const rawSpell of this.ddb.character.spells.class ?? []) {
      if (!rawSpell.definition) continue;
      // If the spell has an ability attached, use that
      let spellCastingAbility: T5eAbility;
      const { classInfo, spell } = CharacterSpellFactory.resolveSpecialClassSpell(this.ddb, rawSpell, this.masteredSpellChoiceIds);

      logger.debug("Class spell parsing, class info", classInfo);
      // DDB lists the spells of class features the character does not have: an optional feature
      // that was not taken (Tasha's Primal Awareness on a ranger who kept Primeval Awareness, even
      // with optional features off) or a feature id missing from the character's classes (the
      // WoW paladin oaths). A taken optional feature resolves above through optionalClassFeatures.
      if (!classInfo) {
        logger.debug(`Skipping ${spell.definition.name}: its feature (${spell.componentId}) is not on the character`);
        continue;
      }
      let klass = DDBDataUtils.getClassFromOptionID(this.ddb, spell.componentId);

      if (!klass) klass = DDBDataUtils.findClassByFeatureId(this.ddb, spell.componentId);

      logger.debug("Class spell, class found?", klass);

      if (CharacterSpellFactory.isFeatureCastClassSpell(classInfo, spell)) {
        if (!this.keepFeatureCastSpell(spell, classInfo.name)) {
          logger.debug(`Skipping ${spell.definition.name} for ${classInfo.name}: the feature casts it`, { classInfo });
          continue;
        }
        logger.debug(`Keeping ${spell.definition.name} for ${classInfo.name}: the spells compendium lacks it`, { classInfo });
      }

      if (hasSpellCastingAbility(spell.spellCastingAbilityId)) {
        spellCastingAbility = convertSpellCastingAbilityId(spell.spellCastingAbilityId);
      } else if (klass) {
        spellCastingAbility = getSpellCastingAbility(klass);
        // force these spells to always be prepared
        spell.alwaysPrepared = true;
      } else {
        // if there is no ability on spell, we default to wis
        spellCastingAbility = "wis";
      }

      if (!spell.alwaysPrepared && !spell.prepared && !spell.countsAsKnownSpell && spell.usesSpellSlot
        && !spell.limitedUse
      ) {
        spell.alwaysPrepared = true;
      }

      const abilityModifier = this._getAbilityModifier(spellCastingAbility);

      const klassName = klass?.definition?.name;

      // add some data for the parsing of the spells into the data structure
      const flagData: IParseSpellFlagData = {
        ddbimporter: {
          dndbeyond: {
            class: klassName,
            lookup: "classFeature",
            lookupName: classInfo.name,
            lookupId: classInfo.id,
            level: this.character.flags?.ddbimporter?.dndbeyond?.totalLevels ?? undefined,
            // a feature can grant one spell several times at higher cast levels (Mass Manipulation)
            castAtLevel: spell.castAtLevel ?? undefined,
            ability: spellCastingAbility,
            mod: abilityModifier,
            dc: 8 + this.proficiencyModifier + abilityModifier,
            overrideDC: false,
            id: spell.id ?? undefined,
            entityTypeId: spell.entityTypeId ?? undefined,
            usesSpellSlot: spell.usesSpellSlot,
            forceMaterial: klass?.definition?.name === "Artificer",
            homebrew: spell.definition.isHomebrew,
            forcePact: klass?.definition?.name === "Warlock",
            alwaysPrepared: spell.alwaysPrepared,
          },
        },
        "tidy5e-sheet": {
          // lowercase like the class spell list path, so both copies of a spell agree
          parentClass: (klass) ? klass.definition.name.toLowerCase() : undefined,
        },
      };

      // Check for duplicate spells, normally domain ones
      // We will import spells from a different class that are the same though
      // as they may come from with different spell casting mods
      const duplicateSpell = klass
        ? this._generated.class.findIndex((existingSpell) =>
          CharacterSpellFactory.isClassFeatureDuplicate(spell, existingSpell, klass.definition.name),
        )
        : -1;
      if (!this._generated.class[duplicateSpell]) {
        const parsedSpell = await DDBSpell.parseSpell(spell, this.character, {
          ddbData: this.ddb,
          namePostfix: `${this._getSpellCount(spell.definition.name)}`,
          generateSummons: this.generateSummons,
          flagData,
        });
        if (flagData.ddbimporter.dndbeyond.class) foundry.utils.setProperty(parsedSpell, "system.sourceItem", `class:${DDBDataUtils.classIdentifierName(flagData.ddbimporter.dndbeyond.class)}`);
        this._granted.class.push(parsedSpell);

        // check for class granted spells here
        if (parsedSpell.flags.ddbimporter?.is2024
          && CharacterSpellFactory.CLASS_GRANTED_SPELLS_2024.includes(parsedSpell.flags.ddbimporter.originalName ?? "")
        ) {
          await this.handleGrantedSpells(spell, "class", flagData, {
            forceCopy: true,
            flags: {
              lookup: "classFeature",
            },
          });
        }

      } else if (spell.alwaysPrepared) {
        // if our new spell is always known we overwrite!
        // it's probably domain
        const parsedSpell = await DDBSpell.parseSpell(spell, this.character, {
          ddbData: this.ddb,
          namePostfix: `${this._getSpellCount(spell.definition.name)}`,
          generateSummons: this.generateSummons,
          flagData,
        });
        if (flagData.ddbimporter.dndbeyond.class) {
          foundry.utils.setProperty(parsedSpell, "system.sourceItem", `class:${DDBDataUtils.classIdentifierName(flagData.ddbimporter.dndbeyond.class)}`);
        }
        this._generated.class[duplicateSpell] = parsedSpell;
      } else {
        // we'll emit a console message if it doesn't match this case for future debugging
        logger.info(`Duplicate Spell ${spell.definition.name} detected in class ${classInfo.name}.`);
      }
    }
  }

  /**
   * Is a spell granted by a class feature the same spellbook entry as one already parsed from that
   * class's spell list? Slot spells match by name; DDB sends cantrips with usesSpellSlot false, so a
   * subclass cantrip also on the class list (Hateful Haunting, Spare the Dying) matches as a cantrip.
   * A feature cantrip with its own limited uses is a separate casting and stays.
   */
  static isClassFeatureDuplicate(spell: IDDBSpellEntry, existingSpell: I5eSpellItem, className: string): boolean {
    const castsAsClassSpell = spell.usesSpellSlot || (spell.definition.level === 0 && !spell.limitedUse);
    if (!castsAsClassSpell) return false;
    return (existingSpell.flags.ddbimporter?.originalName ?? existingSpell.name) === spell.definition.name
      && className === existingSpell.flags.ddbimporter?.dndbeyond.class
      && (!!existingSpell.flags.ddbimporter?.dndbeyond.usesSpellSlot || existingSpell.system.level === 0);
  }

  static CLASS_GRANTED_SPELLS_2024 = [
    "Hunter's Mark",
  ];

  canCast(spell: IDDBSpellEntry) {
    // an at-will grant (Giantkin's Airstep: Feather Fall) never spends a slot, so a slotless character can cast it
    if (spell.limitedUse || spell.definition.level === 0 || spell.usesSpellSlot === false) return true;
    if (!this.slots) return false;
    if (this.pactSlots) return true;
    const levelSlots = utils.arrayRange(9, 1, 1).some((i) => {
      if (spell.definition.level > i) return false;
      const slot = this.slots[`spell${i}` as keyof I5eSpellSlots];
      return slot && Number(slot.max) !== 0;
    });
    return levelSlots;
  }

  /**
   * Whether the text of the feature granting a once-per-rest spell also lets it be cast with spell
   * slots, which is what the slot-castable granted copy stands for: "You can also cast these spells
   * using any spell slots you have", a spell you "always have prepared" (prepared spells take slots),
   * or one "added to your spell list". DDB often sends a second, slot-castable entry for such a
   * spell, but not always (feats and traits in particular), so the text decides. Null when there is
   * no text to read, so the caller keeps the hardcoded per-ruleset lists.
   */
  static grantAllowsSlotCasting(description: string | null | undefined): boolean | null {
    // a plain tag strip; the phrases never span markup and this needs no DOM
    const text = (description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (text === "") return null;
    return (/using (?:any )?spell slots you have/i).test(text)
      || (/always have (?:(?!\.).){0,80}?prepared/i).test(text)
      || (/added to (?:your|the) (?:(?!\.).){0,40}?spell ?list/i).test(text);
  }

  async handleGrantedSpells(spell: IDDBSpellEntry,
    type: keyof ISpellFactorySpellHolder,
    flagData: IParseSpellFlagData,
    { forceCopy = false, flags = {}, slotCasting = null }: IHandleGrantedSpellsFlags = {},
  ) {
    if (spell.definition.level === 0) return;
    if (slotCasting === false) return;
    // the copy stands in for a slot-castable entry DDB did not send; one it already casts with slots needs none
    if (spell.usesSpellSlot && !spell.limitedUse) return;
    if (!forceCopy && !spell.limitedUse) return;
    if (!forceCopy && !this.slots) return;
    const levelSlots = utils.arrayRange(9, 1, 1).some((i) => {
      if (spell.definition.level > i) return false;
      const slot = this.slots[`spell${i}` as keyof I5eSpellSlots];
      return slot && Number(slot.max) !== 0;
    });

    if (!levelSlots && !this.pactSlots) return;

    const dups = (this.ddb.character.spells[type] ?? []).filter((otherSpell) =>
      otherSpell.definition
      && otherSpell.definition.name === spell.definition.name).length > 1;

    if (dups) {
      for (const spells of Object.values(this._generated)) {
        const duplicateSpell: I5eSpellItem = spells.some(
          (existingSpell: I5eSpellItem) =>
            (existingSpell.flags.ddbimporter?.originalName ?? existingSpell.name) === spell.definition.name
            && existingSpell.flags.ddbimporter?.dndbeyond.usesSpellSlot,
        );
        if (duplicateSpell) {
          logger.debug(`Skipping duplicate granted spell ${spell.definition.name} as multiple instances exist`);
          return;
        }
      }
    }

    // also parse spell as non-limited use
    const unlimitedSpell = foundry.utils.duplicate(spell) as IDDBSpellEntry;
    const unlimitedFlags = foundry.utils.deepClone(flagData) as IParseSpellFlagData;
    unlimitedSpell.limitedUse = null;
    unlimitedSpell.usesSpellSlot = true;
    unlimitedSpell.alwaysPrepared = true;
    unlimitedFlags.ddbimporter.dndbeyond.usesSpellSlot = true;
    unlimitedFlags.ddbimporter.dndbeyond.granted = true;
    // not entirely true, might end up with a class here
    unlimitedFlags.ddbimporter.dndbeyond.lookup = flags.lookup ?? type as TParseSpellLookup;
    delete unlimitedSpell.id;
    delete unlimitedFlags.ddbimporter.dndbeyond.id;
    const parsedSpell = await DDBSpell.parseSpell(unlimitedSpell, this.character, {
      ddbData: this.ddb,
      namePrefix: `Gr`,
      namePostfix: `${this._getSpellCount(unlimitedSpell.definition.name)}`,
      generateSummons: this.generateSummons,
      flagData: unlimitedFlags,
    });

    if (type !== "class") CharacterSpellFactory.applyGrantedSpellAbility(parsedSpell, unlimitedSpell);

    const rules = parsedSpell.system.source.rules === "2014" ? "2014" : "2024";
    // the lists only stand in when the granting feature has no text to read
    if (slotCasting === null
      && DICTIONARY.parsing.spellListGrantsIgnore[rules].some((i) => unlimitedFlags.ddbimporter.dndbeyond.lookupName?.includes(i) ?? false)
    ) {
      logger.debug(`Ignoring ${rules} granted spell as not a spell list grant ${parsedSpell.flags.ddbimporter?.originalName}`);
      return;
    }
    this._generated[type].push(parsedSpell);
  }

  async generateRaceSpells() {
    for (const spell of this.ddb.character.spells.race ?? []) {
      if (!spell.definition) continue;
      // for race spells the spell spellCastingAbilityId is on the spell
      // if there is no ability on spell, we default to wis
      let spellCastingAbility: T5eAbility = "wis";
      if (hasSpellCastingAbility(spell.spellCastingAbilityId)) {
        spellCastingAbility = convertSpellCastingAbilityId(spell.spellCastingAbilityId);
      }

      const abilityModifier = this._getAbilityModifier(spellCastingAbility);

      let raceInfo = this.getLookup("race", spell.componentId);

      if (!raceInfo) {
        // for some reason we haven't matched the race option id with the spell
        // this happens with at least the SCAG optional spells casting half elf
        raceInfo = {
          name: "Racial spell",
          id: spell.componentId,
        };
      }

      // add some data for the parsing of the spells into the data structure
      const flagData: IParseSpellFlagData = {
        ddbimporter: {
          dndbeyond: {
            lookup: "race",
            lookupName: raceInfo.name,
            lookupId: raceInfo.id,
            race: this.ddb.character.race.fullName,
            level: spell.castAtLevel ?? undefined,
            ability: spellCastingAbility,
            mod: abilityModifier,
            dc: 8 + this.proficiencyModifier + abilityModifier,
            overrideDC: false,
            id: spell.id ?? undefined,
            entityTypeId: spell.entityTypeId ?? undefined,
            usesSpellSlot: spell.usesSpellSlot,
            homebrew: spell.definition.isHomebrew,
            alwaysPrepared: spell.alwaysPrepared,
          },
        },
      };

      if ((this.ddb.character.spells.race ?? []).filter((sp) =>
        sp.definition
        && sp.definition.name === spell.definition.name).length === 1
      ) {
        await this.handleGrantedSpells(spell, "race", flagData, {
          slotCasting: CharacterSpellFactory.grantAllowsSlotCasting(
            foundry.utils.getProperty(raceInfo, "data.definition.description") as string | undefined,
          ),
        });
      }
      if (!this.canCast(spell)) continue;
      const parsedSpell = await DDBSpell.parseSpell(spell, this.character, {
        ddbData: this.ddb,
        namePostfix: `${this._getSpellCount(spell.definition.name)}`,
        generateSummons: this.generateSummons,
        flagData,
      });
      CharacterSpellFactory.applyGrantedSpellAbility(parsedSpell, spell);
      // the granting racial trait is imported as a feat item; the fallback lookup names no document
      if (raceInfo.data) {
        // a lineage's spells sit on DDB's "... Spells" companion trait, which is never imported: the
        // picked lineage's document grants them
        const lineageSource = SpeciesLineage.spellSourceIdentifier(this.ddb, raceInfo.name, this.ddbCharacter?._ddbRace);
        foundry.utils.setProperty(parsedSpell, "system.sourceItem", lineageSource
          ? `feat:${lineageSource}`
          : this.builtFeatureSourceItem("race", raceInfo));
      }
      // this._generated.race.push(parsedSpell);
      this._granted.race.push(parsedSpell);
    }
  }

  async generateFeatSpells() {
    for (const spell of this.ddb.character.spells.feat ?? []) {
      if (!spell.definition) continue;
      // If the spell has an ability attached, use that
      // if there is no ability on spell, we default to wis
      let spellCastingAbility: T5eAbility = "wis";
      if (hasSpellCastingAbility(spell.spellCastingAbilityId)) {
        spellCastingAbility = convertSpellCastingAbilityId(spell.spellCastingAbilityId);
      }

      const abilityModifier = this._getAbilityModifier(spellCastingAbility);

      let featInfo = this.getLookup("feat", spell.componentId);

      if (!featInfo) {
        // for some reason we haven't matched the feat option id with the spell
        // we fiddle the result
        featInfo = {
          name: "Feat option spell",
          id: spell.componentId,
        };
      }

      const featName = featInfo.data?.definition?.name ?? featInfo.data?.name;
      if (featName && DICTIONARY.parsing.ignoreSpellsGrantedByFeats.includes(featName) && !this.keepFeatureCastSpell(spell, featName)) {
        logger.debug(`Skipping ${spell.definition.name} for ${featInfo.name} as included in feature ignore list`, {
          featName,
          featInfo,
        });
        continue;
      }

      const featEntry = this.ddb.character.feats.find((feat) => feat.definition.id === featInfo.id);
      if (featEntry && !DDBDataUtils.isFeatActive(this.ddb, featEntry)) {
        logger.debug(`Skipping ${spell.definition.name} for ${featInfo.name} as the feat is not active`, { featEntry });
        continue;
      }

      // add some data for the parsing of the spells into the data structure
      const flagData: IParseSpellFlagData = {
        ddbimporter: {
          dndbeyond: {
            lookup: "feat",
            lookupName: featInfo.name,
            lookupId: featInfo.id,
            level: spell.castAtLevel ?? undefined,
            ability: spellCastingAbility,
            mod: abilityModifier,
            dc: 8 + this.proficiencyModifier + abilityModifier,
            overrideDC: false,
            id: spell.id ?? undefined,
            entityTypeId: spell.entityTypeId ?? undefined,
            usesSpellSlot: spell.usesSpellSlot,
            homebrew: spell.definition.isHomebrew,
            alwaysPrepared: spell.alwaysPrepared,
          },
        },
      };

      if ((this.ddb.character.spells.feat ?? []).filter((sp) =>
        sp.definition
        && sp.definition.name === spell.definition.name).length === 1
      ) {
        const slotCasting = CharacterSpellFactory.grantAllowsSlotCasting(featInfo.data?.definition?.description);
        if (slotCasting) {
          await this.handleGrantedSpells(spell, "feat", flagData, {
            forceCopy: true,
            slotCasting,
          });
        }
      }
      if (!this.canCast(spell)) continue;
      const parsedSpell = await DDBSpell.parseSpell(spell, this.character, {
        ddbData: this.ddb,
        namePostfix: `${this._getSpellCount(spell.definition.name)}`,
        generateSummons: this.generateSummons,
        flagData,
      });
      CharacterSpellFactory.applyGrantedSpellAbility(parsedSpell, spell);
      if (featInfo.data) {
        foundry.utils.setProperty(parsedSpell, "system.sourceItem", this.builtFeatureSourceItem("feat", featInfo));
      }
      // if (spell.definition.level === 0) {
      //   this._generated.feat.push(parsedSpell);
      // } else {
      //   this._granted.feat.push(parsedSpell);
      // }
      this._granted.feat.push(parsedSpell);
    }
  }

  async generateBackgroundSpells() {
    if (!this.ddb.character.spells.background) this.ddb.character.spells.background = [];
    for (const spell of this.ddb.character.spells.background) {
      if (!spell.definition) continue;
      // If the spell has an ability attached, use that
      // if there is no ability on spell, we default to wis
      let spellCastingAbility: T5eAbility = "wis";
      if (hasSpellCastingAbility(spell.spellCastingAbilityId)) {
        spellCastingAbility = convertSpellCastingAbilityId(spell.spellCastingAbilityId);
      }

      const abilityModifier = this._getAbilityModifier(spellCastingAbility);

      // add some data for the parsing of the spells into the data structure
      const flagData: IParseSpellFlagData = {
        ddbimporter: {
          dndbeyond: {
            lookup: "background",
            lookupName: "Background",
            level: spell.castAtLevel ?? undefined,
            ability: spellCastingAbility,
            mod: abilityModifier,
            dc: 8 + this.proficiencyModifier + abilityModifier,
            overrideDC: false,
            id: spell.id ?? undefined,
            entityTypeId: spell.entityTypeId ?? undefined,
            usesSpellSlot: spell.usesSpellSlot,
            homebrew: spell.definition.isHomebrew,
            alwaysPrepared: spell.alwaysPrepared,
          },
        },
      };

      if (this.ddb.character.spells.background.filter((sp) => sp.definition
        && sp.definition.name === spell.definition.name).length === 1
      ) {
        const background = this.ddb.character.background?.definition;
        await this.handleGrantedSpells(spell, "background", flagData, {
          slotCasting: CharacterSpellFactory.grantAllowsSlotCasting(
            background ? `${background.featureDescription ?? ""} ${background.description ?? ""}` : null,
          ),
        });
      }
      if (!this.canCast(spell)) continue;
      const parsedSpell = await DDBSpell.parseSpell(spell, this.character, {
        ddbData: this.ddb,
        namePostfix: `${this._getSpellCount(spell.definition.name)}`,
        generateSummons: this.generateSummons,
        flagData,
      });
      CharacterSpellFactory.applyGrantedSpellAbility(parsedSpell, spell);
      const background = this.ddb.character.background;
      const backgroundName = background?.definition?.name ?? background?.customBackground?.name;
      if (backgroundName) {
        foundry.utils.setProperty(parsedSpell, "system.sourceItem", CharacterSpellFactory.featureSourceItem("background", backgroundName));
      }
      this._generated.background.push(parsedSpell);
    }
  }

  async _setCompendiumSource() {
    const spellCompendium = CompendiumHelper.getCompendiumType("spells", false);
    if (!spellCompendium) {
      logger.warn("Unable to find spell compendium for spell compendium source linking");
      return;
    }
    await CompendiumHelper.loadCompendiumIndex("spells", {
      fields: SPELL_COMPENDIUM_INDEX_FIELDS,
    });

    // captured in a local so the narrowing above applies inside the closure
    const spellCompendiumIndex = spellCompendium.index;

    function setLink(spell: I5eSpellItem) {
      if (!spell) return;
      const lookup = spellCompendiumIndex.find((s1) => {
        const s = s1 as unknown as ISpellCompendiumIndexEntry;
        if (!s.flags?.ddbimporter?.definitionId) return false;
        if (!spell.flags?.ddbimporter?.definitionId) return false;
        return s.flags.ddbimporter.definitionId === spell.flags.ddbimporter.definitionId;
      });

      if (lookup) foundry.utils.setProperty(spell, "_stats.compendiumSource", lookup.uuid);
      else {
        logger.warn(`Spell ${spell.name} not found in compendium for spell list linking`);
      }
    }

    for (const [key, spells] of Object.entries(this._generated)) {
      for (const spell of spells) {
        setLink(spell);
      }
      this._generated[key as keyof ISpellFactorySpellHolder] = spells;
    }

    for (const [key, spells] of Object.entries(this._granted)) {
      for (const spell of spells) {
        setLink(spell);
      }
      this._granted[key as keyof ISpellFactorySpellHolder] = spells;
    }
  }

  /**
   * Every spell this factory parsed: the spellbook (`processed`) and the spells granted by class
   * features, species and feats, which reach the actor through the feature factory's spell
   * advancements instead. Die-modifier bakes must cover both.
   */
  _allParsedSpells(): I5eSpellItem[] {
    return [...new Set([...this.processed, ...Object.values(this._granted).flat()])];
  }

  /**
   * Bake the 2024 Healer feat's healing-die reroll onto the character's healing spells, flagging
   * each spell it changed. Every import re-parses the spells, so there is never a stale reroll to
   * strip when the feat goes away or AC5e turns up.
   */
  _applyHealingRerolls() {
    if (!this.healingReroll) return;
    for (const spell of this._allParsedSpells()) {
      const applied = SpellDataUtils.applyHealingDieModifiers(spell, CharacterSpellFactory.HEALING_REROLL_MODIFIERS);
      if (applied) foundry.utils.setProperty(spell, "flags.ddbimporter.healingReroll", true);
    }
  }

  /**
   * Bake Elemental Adept's "treat a 1 as a 2" onto the damage parts of the character's spells that
   * deal the chosen damage type, recording the stamped types on each spell it changed. Every import
   * re-parses the spells, so a dropped feat or changed type leaves nothing to strip.
   */
  _applyElementalAdept() {
    if (this.elementalAdeptTypes.length === 0) return;
    const modifiers = CharacterSpellFactory.ELEMENTAL_ADEPT_MODIFIERS;
    for (const spell of this._allParsedSpells()) {
      // a part is only stamped when every damage type it offers is a chosen one
      if (SpellDataUtils.applyDamageDieModifiers(spell, modifiers, this.elementalAdeptTypes)) {
        foundry.utils.setProperty(spell, "flags.ddbimporter.elementalAdept", [...this.elementalAdeptTypes]);
      }
    }
  }

  async generateCharacterSpells() {
    // each class has an entry here, each entry has spells
    // we loop through each class and process
    await this.generateClassSpells();

    // Parse any spells granted by class features, such as Barbarian Totem
    await this.generateSpecialClassSpells();

    // unprepared cantrips
    await this.generateUnpreparedCantrips();

    // Race spells are handled slightly differently
    await this.generateRaceSpells();

    // feat spells are handled slightly differently
    await this.generateFeatSpells();

    // background spells are handled slightly differently
    await this.generateBackgroundSpells();

    await this._setCompendiumSource();

    this.processed = Object.values(this._generated).flat();

    this._applyHealingRerolls();
    this._applyElementalAdept();

    return this.processed.sort((a, b) => a.name.localeCompare(b.name));
  }
}
