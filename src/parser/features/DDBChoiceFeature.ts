import DDBFeature from "./DDBFeature";
import { utils, logger, DDBEffectImporter } from "../../lib/_module";
import { DICTIONARY } from "../../config/_module";
import { DDBDataUtils, DDBModifiers, SpeciesLineage } from "../lib/_module";
import DDBFeatureMixin from "./DDBFeatureMixin";
import AdvancementHelper from "../advancements/AdvancementHelper";
import AdvancementBuilder from "../advancements/AdvancementBuilder";
import SpellListExtractor from "../enrichers/data/SpellListExtractor";

export default class DDBChoiceFeature extends DDBFeature {

  static KEEP_CHOICE_FEATURE = DICTIONARY.parsing.choiceFeatures.KEEP_CHOICE_FEATURE;

  static KEEP_CHOICE_FEATURE_NAME = DICTIONARY.parsing.choiceFeatures.KEEP_CHOICE_FEATURE_NAME;

  static KEEP_CHOICE_FEATURE_NAME_STARTSWITH = DICTIONARY.parsing.choiceFeatures.KEEP_CHOICE_FEATURE_NAME_STARTSWITH;

  static FOLD_CHOICE_INTO_PARENT = DICTIONARY.parsing.choiceFeatures.FOLD_CHOICE_INTO_PARENT;

  static NO_FEATURE_PREFIX_NAME = DICTIONARY.parsing.choiceFeatures.NO_FEATURE_PREFIX_NAME;

  static CHOICE_FEATURE_PREFIX_RENAME = DICTIONARY.parsing.choiceFeatures.CHOICE_FEATURE_PREFIX_RENAME;

  static NO_CHOICE_BUILD = DICTIONARY.parsing.choiceFeatures.NO_CHOICE_BUILD;

  static NO_CHOICE_ACTIVITY = DICTIONARY.parsing.choiceFeatures.NO_CHOICE_ACTIVITY;

  static OVERRIDE_CHOICE_FEATURE = DICTIONARY.parsing.choiceFeatures.OVERRIDE_CHOICE_FEATURE;

  static DISCARD_CHOICE_FEATURE = DICTIONARY.parsing.choiceFeatures.DISCARD_CHOICE_FEATURE;

  static FORCE_FEAT_CHOICES = DICTIONARY.parsing.choiceFeatures.FORCE_FEAT_CHOICES;

  static SPELL_TABLE_OPTION_GRANTS = DICTIONARY.parsing.choiceFeatures.SPELL_TABLE_OPTION_GRANTS;

  static OPTION_NAME_IDENTIFIERS = DICTIONARY.parsing.choiceFeatures.OPTION_NAME_IDENTIFIERS;

  declare _levelScale: IDDBClassFeatureLevelScale | null;

  declare _levelScales: IDDBClassFeatureLevelScale[] | null;

  declare _limitedUse: IDDBClassFeatureLimitedUse[] | null;

  declare _classOption: IDDBOptionEntry | null | undefined;

  declare _classFeatureComponent: IDDBClassFeature | IDDBRacialTrait | undefined;

  override _prepare() {
    this._levelScale = null;
    this._levelScales = null;
    this._limitedUse = null;
    this._classOption = null;

    this._classFeatureComponent = DDBDataUtils.findComponentByComponentId(this.ddbData, this.ddbDefinition.id);

    if (!this._classFeatureComponent) {
      this._classOption = [
        this.ddbData.character.options.race ?? [],
        this.ddbData.character.options.class ?? [],
        this.ddbData.character.options.feat ?? [],
      ]
        .flat()
        .find((option) => option.definition.id === this.ddbDefinition.componentId);
      if (this._classOption) {
        this._classFeatureComponent = DDBDataUtils.findComponentByComponentId(this.ddbData, this._classOption.componentId);
      }
    }

    if (this._classFeatureComponent) {
      // levelScale/levelScales/limitedUse only exist on class feature components
      this._levelScale = foundry.utils.getProperty(this._classFeatureComponent, "levelScale") as IDDBClassFeatureLevelScale | null;
      this._levelScales = foundry.utils.getProperty(this._classFeatureComponent, "definition.levelScales") as IDDBClassFeatureLevelScale[] | null;
      this._limitedUse = foundry.utils.getProperty(this._classFeatureComponent, "definition.limitedUse") as IDDBClassFeatureLimitedUse[] | null;
    }

    // mergeObject mutates this.data.flags in place
    foundry.utils.mergeObject(this.data.flags, this.extraFlags);

  }

  override _generateSystemSubType() {
    super._generateSystemSubType();

    const classFeatureName = foundry.utils.getProperty(this, "_classFeatureComponent.definition.name") as string;
    if (!classFeatureName) return;
    const subType = DDBFeatureMixin.getFeatureSubtype(classFeatureName, "class", true);
    if (subType) foundry.utils.setProperty(this.data, "system.type.subtype", subType);

  }


  override async build(choice: IDDBChoiceResult) {
    try {
      this._currentChoice = choice;
      this._generateSystemType();

      logger.debug(`Building choice ${choice.label} for ${this.data.name}`);
      const originalName = `${this.data.name}`;

      if (this.data.name === choice.label) {
        this._generateSystemSubType();
        return;
      }

      const replaceRegex = new RegExp(`${this.data.name}(?:\\s*)- `);
      this.data.name = !DDBChoiceFeature.KEEP_CHOICE_FEATURE_NAME.includes(this.ddbDefinition.name)
        && !DDBChoiceFeature.KEEP_CHOICE_FEATURE_NAME_STARTSWITH.some((prefix) => this.ddbDefinition.name.startsWith(prefix))
        && choice.label
        ? choice.label.startsWith(this.data.name.trim())
          ? choice.label.replace(replaceRegex, `${this.data.name}: `)
          : `${this.data.name}: ${choice.label}`
        : this.data.name;
      if (DDBChoiceFeature.NO_FEATURE_PREFIX_NAME.includes(this.ddbDefinition.name)) {
        const replace2Regex = new RegExp(`(${this.ddbDefinition.name}(?:[\\s:-]*))`);
        this.data.name = `${this.data.name}`.replace(replace2Regex, "");
      }

      const renamedPrefix = DDBChoiceFeature.CHOICE_FEATURE_PREFIX_RENAME[this.ddbDefinition.name];
      if (renamedPrefix) {
        const replace3Regex = new RegExp(`^${utils.escapeRegExp(this.ddbDefinition.name)}(?:\\s*[:-]\\s*)`);
        this.data.name = `${this.data.name}`.replace(replace3Regex, `${renamedPrefix}: `);
      }

      this.data.name = utils.nameString(this.data.name);
      const intMatch = /^(\d+: )(.*)$/;
      const intNameMatch = intMatch.exec(this.data.name);
      if (intNameMatch) {
        this.data.name = intNameMatch[2].trim();
      }
      // "(5 points)", but also "(2 or 6 points)" and "(2 or more points)";
      // the first number is the minimum spend
      const namePointRegex = /(.*) \((\d+)(?: or (?:more|\d+))? points?\)/i;
      const nameMatch = this.data.name.match(namePointRegex);
      if (nameMatch) {
        this.data.name = nameMatch[1];
        this.resourceCharges = Number.parseInt(nameMatch[2]);
      }
      this.originalName = `${this.data.name}`;
      foundry.utils.setProperty(this.data, "flags.ddbimporter.originalName", this.originalName);
      await this.loadEnricher();
      this._generateSystemSubType();

      // get description for chris premades
      this.ddbDefinition.description = this.isLineageChoiceOption
        ? SpeciesLineage.optionDescription({
          traitDescription: this.ddbDefinition.description ?? "",
          optionDescription: choice.description ?? "",
          label: choice.label ?? "",
        })
        : choice.description ?? "";
      this.ddbDefinition.snippet = foundry.utils.getProperty(choice, "snippet") as string ?? "";
      this._generateOptionPrerequisites(choice);
      this._generateDescription({ forceFull: true });
      foundry.utils.setProperty(this.data, "flags.ddbimporter.initialFeature", foundry.utils.deepClone(this.data.system.description));
      foundry.utils.setProperty(this.ddbDefinition, "flags.ddbimporter.dndbeyond.choice", choice);

      this._checkSummons();
      await this._generateSummons();
      await this._generateCompanions();
      if (!this.enricher.stopDefaultActivity) {
        await this._generateActivity();
      }
      await this.enricher.addAdditionalActivities(this);

      this._generateLimitedUse();
      await this._generateSpellTableGrants();
      // the default activity above was skipped for want of uses the option text only now supplied
      if (this.usesFromDescription && !this.enricher.stopDefaultActivity
        && "activities" in this.data.system && Object.keys(this.data.system.activities ?? {}).length === 0) {
        await this._generateActivity();
      }
      this._generateDescription({ forceFull: false });

      foundry.utils.setProperty(this.data, "flags.ddbimporter.dndbeyond.choice", {
        parentName: originalName,
        label: choice.label,
        choiceId: choice.choiceId,
        componentId: choice.componentId,
        componentTypeId: choice.componentTypeId,
        parentChoiceId: choice.parentChoiceId,
        subType: choice.subType,
        wasOption: choice.wasOption,
        entityTypeId: choice.entityTypeId,
        type: choice.type,
        optionId: choice.optionId,
        optionComponentId: choice.optionComponentId,
      });

      this.data._id = foundry.utils.randomID();

      this.cleanup();
      await this.enricher.addDocumentAdvancements();
      await this.enricher.addDocumentOverride();
      if (this.isLineageChoiceOption) {
        this.data.name = SpeciesLineage.optionName(choice.label, this.ddbDefinition.name);
        foundry.utils.setProperty(this.data, "flags.ddbimporter.lineageOption", true);
        this._generateLineageTraitAdvancement(choice);
        this._generateLineagePrerequisites();
      }
      await this._addEffects(choice, this.type);
      this._final();
      await this.enricher.cleanup();

    } catch (err) {
      logger.warn(
        `Unable to Generate Choice Action: ${this.name}, please log a bug report. Err: ${utils.errorMessage(err)}`,
        "extension",
      );
      logger.error(`Unable to Generate Choice Action: ${this.name}`, err);
    }
  }

  /**
   * An option that is a table of spells by class level (a 2024 Circle of the Land land) grants
   * each row's spells always prepared at that level, as the SRD's land features do. On a character
   * import CharacterFeatureFactory.linkSpells records DDB's copies of them in the grants.
   */
  async _generateSpellTableGrants() {
    if (this.is2014 || !DDBChoiceFeature.SPELL_TABLE_OPTION_GRANTS.includes(utils.nameString(this.ddbDefinition.name))) return;
    const extractor = new SpellListExtractor({
      name: this.data.name,
      description: this.ddbDefinition.description,
      is2014: this.is2014,
      is2024: this.is2024,
    });
    const spellsByLevel = extractor.extractSpells(true);
    for (const [levelString, names] of Object.entries(spellsByLevel)) {
      const level = Number.parseInt(levelString);
      if (!Number.isFinite(level) || names.length === 0) continue;
      const advancement = await AdvancementHelper.getSpellGrantAdvancement({
        name: this.data.name,
        spellGrants: names.map((name) => ({ name, level })),
        spellLinks: this.spellLinks,
        method: "spell",
        requireSlot: false,
        prepared: CONFIG.DND5E.spellPreparationStates.always.value,
        level,
        is2024: this.is2024,
      });
      this._addAdvancement(advancement);
    }
  }

  /**
   * Reads an option's prerequisite line ("Level 5+ Warlock, Thirsting Blade Invocation", or 2014's
   * "15th level, Pact of the Chain feature") into the class level and the names of the items it
   * needs. Conditions that name no single item ("a Warlock Cantrip That Deals Damage", "hex spell
   * or a warlock feature that curses") are left out.
   */
  static parseOptionPrerequisites(description: string): { level: number | null; invocations: string[]; features: string[] } {
    const result = { level: null as number | null, invocations: [] as string[], features: [] as string[] };
    const paragraph = (description.match(/<p[^>]*>.*?<\/p>/gis) ?? [])
      .map((p) => utils.replaceHtmlSpaces(utils.stripHtml(p)))
      .find((p) => (/^Prerequisites?:/i).test(p));
    if (!paragraph) return result;

    const line = paragraph.replace(/^Prerequisites?:\s*/i, "").replace(/\.$/, "");
    for (const segment of line.split(",").map((s) => s.trim())) {
      const level = (/^Level (\d+)\+/i).exec(segment) ?? (/^(\d+)(?:st|nd|rd|th)[\s-]level\b/i).exec(segment);
      if (level) {
        result.level = Number.parseInt(level[1]);
        continue;
      }
      const item = (/^(.+?) (invocation|feature)$/i).exec(segment);
      if (!item || (/^an? /i).test(item[1]) || (/ or /i).test(item[1])) continue;
      if (item[2].toLowerCase() === "invocation") result.invocations.push(item[1]);
      else result.features.push(item[1]);
    }
    return result;
  }

  /**
   * The identifier of a sibling option named `label`. Options of an OPTION_NAME_IDENTIFIERS feature
   * use the option's own name, without the bracketed pick DDB adds to a repeatable option
   * ("Agonizing Blast (Eldritch Blast)" is the SRD's "agonizing-blast"); other options carry the
   * parent's name prefix, as their names do.
   */
  _optionIdentifier(label: string): string {
    const parentName = utils.nameString(this.ddbDefinition.name);
    if (DDBChoiceFeature.OPTION_NAME_IDENTIFIERS.includes(parentName)) {
      return DDBDataUtils.featureIdentifier(utils.nameString(label).replace(/\s*\([^)]*\)$/, ""), this.klass);
    }
    const current = utils.nameString(this._currentChoice?.label ?? "");
    const prefix = current && this.originalName.endsWith(current)
      ? this.originalName.slice(0, -current.length)
      : "";
    return DDBDataUtils.featureIdentifier(`${prefix}${utils.nameString(label)}`, this.klass);
  }

  /**
   * An option of a species lineage trait that carries its own choice (a Drow option of Elven
   * Lineage), built as a lineage document of its own under the book's name and identifier.
   */
  get isLineageChoiceOption(): boolean {
    return this.type === "race" && Boolean(this._currentChoice)
      && SpeciesLineage.isChoiceTrait(this.ddbDefinition.name, this.ddbCharacter?._ddbRace);
  }

  /**
   * A lineage option is offered by its trait's ItemChoice, which any `lineage` race feature can be
   * dropped into, so like the official lineages it requires its species (`race:elf`).
   */
  _generateLineagePrerequisites() {
    const species = this.ddbCharacter?._ddbRace;
    const identifier = species?.data?.system?.identifier;
    if (!species || !identifier || !("prerequisites" in this.data.system)) return;
    const item = `race:${identifier}`;
    this.data.system.prerequisites.items ??= [];
    if (!this.data.system.prerequisites.items.includes(item)) this.data.system.prerequisites.items.push(item);
    if ("requirements" in this.data.system) this.data.system.requirements = species.baseRaceName;
  }

  /**
   * The damage resistance a lineage grants (a Tiefling legacy's), as the official lineage documents
   * carry it: a Trait advancement on the option. DDB attaches the resistance to the picked option, so
   * it is read from the option's modifiers. On a character import it is recorded as applied.
   */
  _generateLineageTraitAdvancement(choice: IDDBChoiceResult) {
    if (!("advancement" in this.data.system) || !choice.optionId) return;
    // resistances are effect-excluded modifiers, which getModifiers drops by default
    const mods = DDBModifiers.getModifiers(this.ddbData, "race", true)
      .filter((mod) => String(mod.componentId) === String(choice.optionId));
    const grants = AdvancementHelper.conditionValuesFromMods(mods);
    if (grants.length === 0) return;
    const advancement = AdvancementBuilder.buildTraitGrant({
      name: this.data.name,
      level: 0,
      grants,
      applied: !this.isMuncher,
    });
    this.data.system.advancement ??= {};
    (this.data.system.advancement as Record<string, I5eAdvancement>)[advancement._id as string] = advancement;
  }

  override _defaultIdentifier(): string {
    if (this.isLineageChoiceOption) {
      return SpeciesLineage.optionIdentifier(this.ddbDefinition.name, this._currentChoice?.label);
    }
    // the constructor sets an identifier before any choice is built
    const label = this._currentChoice?.label;
    if (!label || !DDBChoiceFeature.OPTION_NAME_IDENTIFIERS.includes(utils.nameString(this.ddbDefinition.name))) {
      return super._defaultIdentifier();
    }
    return this._optionIdentifier(label);
  }

  /**
   * DDB options carry no structured prerequisites, so the level otherwise comes from the parent
   * feature (1 for every 2024 invocation). The item checks follow the SRD invocations
   * (`feat:<identifier>`): a named invocation is a sibling option, a named feature is built under
   * its own name (the 2014 Pact Boon options).
   */
  _generateOptionPrerequisites(choice: IDDBChoiceResult) {
    if (!("prerequisites" in this.data.system)) return;
    const { level, invocations, features } = DDBChoiceFeature.parseOptionPrerequisites(choice.description ?? "");
    const prerequisites = this.data.system.prerequisites;
    if (level) prerequisites.level = level;

    const identifiers = [
      ...invocations.map((name) => this._optionIdentifier(name)),
      ...features.map((name) => DDBDataUtils.featureIdentifier(name, this.klass)),
    ];
    if (identifiers.length === 0) return;
    prerequisites.items ??= [];
    for (const identifier of identifiers) {
      const item = `feat:${identifier}`;
      if (!prerequisites.items.includes(item)) prerequisites.items.push(item);
    }
  }

  static NEVER_CHOICES = DICTIONARY.parsing.nonItemChoiceLabels;

  static _copyFlags = [
    "class",
    "classId",
    "baseName",
    "fullRaceName",
    "baseRaceName",
    "groupName",
    "isLineage",
    "optionalFeature",
    "subClass",
    "subClassId",
  ];


  /**
   * Folds the summon activities of a second document (a choice child, or a duplicate copy of the
   * feature) into the first document's summon activity: the other document parsed the stat block,
   * so its bonuses, match rules and actor profiles belong on the surviving summon. A profile whose
   * actor is already linked is not added twice.
   */
  static foldChoiceSummons(
    parentActivities: I5eFeatSystemData["activities"],
    choiceActivities: I5eFeatSystemData["activities"],
  ): boolean {
    let folded = false;
    for (const activity of Object.values(parentActivities)) {
      if (activity.type !== "summon") continue;
      for (const cActivity of Object.values(choiceActivities)) {
        if (cActivity.type !== "summon") continue;
        activity.bonuses = cActivity.bonuses;
        activity.match = cActivity.match;
        if (!activity.profiles) activity.profiles = [];
        const linked = new Set(activity.profiles.map((profile) => profile.uuid).filter(Boolean));
        for (const profile of cActivity.profiles ?? []) {
          if (profile.uuid && linked.has(profile.uuid)) continue;
          activity.profiles.push(profile);
        }
        folded = true;
      }
    }
    return folded;
  }

  /**
   * A compendium munch drives the mule through a feature's options one pass at a time, so each
   * pass has a single chosen option. Merging it into the parent, as a character import does, left
   * one parent-flagged copy per option in the compendium (the parent's DDB id and originalName, no
   * isChoice): the feature lookup then found several equal matches and the choice advancement
   * found no options. A munch therefore always keeps the option as its own document. A pass can
   * offer just the one option even when the feature has more (Improved Blessed Strikes follows the
   * earlier Blessed Strikes pick), so the offered count cannot tell them apart. Companion features
   * keep their own fold. Species are left alone: their compendium lookup (DDBRace) is built on one
   * merged trait per option, matched by isChoiceFeature and the option id.
   */
  static munchKeepsLoneChoice(ddbFeature: DDBFeature): boolean {
    return ddbFeature.isMuncher
      && ["class", "subclass"].includes(ddbFeature.type)
      && !ddbFeature.isCompanionFeatureOption
      && !ddbFeature.isCompanionFeature;
  }

  static async buildChoiceFeatures(ddbFeature: DDBFeature, allFeatures = false): Promise<T5eFeatureMixinDataTypes[]> {
    const features: T5eFeatureMixinDataTypes[] = [];
    if (ddbFeature.suppressesChoiceBuild) {
      logger.debug(`Skipping choice build for ${ddbFeature.originalName}`);
      return features;
    }
    if (ddbFeature.type === "feat" && !DDBChoiceFeature.FORCE_FEAT_CHOICES.includes(ddbFeature.ddbDefinition.name)) return features;
    const parseAllFeatures = ddbFeature.enricher.parseAllChoiceFeatures || allFeatures;
    const choices = (parseAllFeatures ? ddbFeature._parentOnlyChoices : ddbFeature._parentOnlyChosen)
      .filter((c) =>
        !DDBChoiceFeature.NEVER_CHOICES.includes(c.label)
        && !DICTIONARY.actor.skills.map((s) => s.label).includes(c.label)
        && !DICTIONARY.actor.proficiencies.filter((p) => p.type === "Tool")
          .map((p) => p.name).includes(utils.nameString(c.label))
        // proficiency and spellbook picks beside a real option (a mixed pool)
        && !ddbFeature.isPickOnlyChoice(c),
      );
    logger.debug(`Processing Choice Features ${choices.map((c) => c.label).join(",")}`, {
      _choices: ddbFeature._choices,
      _parentOnlyChoices: ddbFeature._parentOnlyChoices,
      _parentOnlyChosen: ddbFeature._parentOnlyChosen,
      choices,
      _chosen: ddbFeature._chosen,
      feature: ddbFeature,
      allFeatures,
    });

    const extraFlags = {
      ddbimporter: {
        summons: {
          folder: ddbFeature.originalName,
        },
        isChoice: true,
      },
    };

    for (const flag of DDBChoiceFeature._copyFlags) {
      const realFlag = foundry.utils.getProperty(ddbFeature.data.flags, `ddbimporter.${flag}`);
      if (realFlag) {
        foundry.utils.setProperty(extraFlags, `ddbimporter.${flag}`, realFlag);
      }
    }
    // a species trait's text can carry a limit its option texts leave out ("Once you use this trait's
    // Bonus Action, you can't do so again until you finish a Long Rest"), and the chosen option stands
    // in for the trait, so it takes that limit. A class feature parent is emitted beside its options
    // and holds its own limit. A limit sentence an option repeats belongs to that option alone
    const parentDescription = ddbFeature.ddbDefinition.description ?? "";
    const parentLimit = ddbFeature.type === "race" ? DDBDataUtils.getDescriptionLimitSentence(parentDescription)?.[0] : undefined;
    const parentLimitShared = Boolean(parentLimit) && ![...ddbFeature._choices, ...ddbFeature._parentOnlyChoices]
      .some((option) => DDBDataUtils.limitText(option.description ?? "").includes(parentLimit!));

    for (const choice of choices) {
      logger.debug(`Processing Choice Feature ${choice.label} for ${ddbFeature.data.name}`);
      const choiceFeature = new DDBChoiceFeature({
        ddbData: ddbFeature.ddbData,
        ddbDefinition: foundry.utils.deepClone(ddbFeature.ddbDefinition),
        type: ddbFeature.type,
        rawCharacter: ddbFeature.rawCharacter,
        extraFlags,
        ddbCharacter: ddbFeature.ddbCharacter,
        documentType: ddbFeature.documentType,
        fallbackEnricher: ddbFeature.fallbackEnricher,
      });
      if (parentLimitShared) choiceFeature.limitParentDescription = parentDescription;
      await choiceFeature.build(choice);
      logger.debug(`DDBChoiceFeature.buildChoiceFeatures: ${choiceFeature.ddbDefinition.name}`, {
        choiceFeature,
        choice,
        ddbFeature,
        choices,
      });
      // console.warn(`Choice generation ${choiceFeature.data.name}`, {
      //   data: deepClone(choiceFeature.data),
      // });
      if (DDBChoiceFeature.DISCARD_CHOICE_FEATURE.includes(ddbFeature.originalName)) {
        logger.debug(`Discarding Choice Feature ${choiceFeature.data.name} for ${ddbFeature.originalName}`);
        continue;
      }

      // a folded option is part of its feature: it always merges, munches included, and the
      // parent keeps its own name
      const fold = DDBChoiceFeature.FOLD_CHOICE_INTO_PARENT.includes(ddbFeature.originalName);
      // a lineage trait offers its lineage through an ItemChoice, so the picked lineage stays a
      // document of its own (SpeciesLineage). Unlike KEEP_CHOICE_FEATURE this leaves the trait-only
      // check alone: a lineage trait whose options are just a spellcasting ability builds none.
      const keepsLineage = choiceFeature.isLineageChoiceOption;
      if (choices.length === 1
        && (fold || (!DDBChoiceFeature.KEEP_CHOICE_FEATURE.includes(ddbFeature.originalName)
          && !keepsLineage
          && !DDBChoiceFeature.munchKeepsLoneChoice(ddbFeature)))
      ) {
        logger.debug(`Merging Choice Feature ${choiceFeature.data.name} into parent feature ${ddbFeature.originalName}`);
        if (!fold) ddbFeature.data.name = choiceFeature.data.name;
        // a species trait merged with its one option is that option ("Draconic Ancestry: Gold
        // Dragon"), so it takes the option's identifier: every ancestry munched into the species
        // pack would otherwise share the trait's, as would a character's pick
        if (!fold && ddbFeature.type === "race" && !ddbFeature.enricher.identifier
          && choiceFeature.data.system.identifier
        ) {
          ddbFeature.identifier = choiceFeature.data.system.identifier;
          ddbFeature.data.system.identifier = choiceFeature.data.system.identifier;
        }
        const featureSystem = ddbFeature.data.system as I5eFeatSystemData;
        const choiceSystem = choiceFeature.data.system as I5eFeatSystemData;
        if ((Object.keys(featureSystem.activities).length === 0
          && !DDBChoiceFeature.NO_CHOICE_ACTIVITY.some((a) => ddbFeature.originalName.startsWith(a)))
          || DDBChoiceFeature.OVERRIDE_CHOICE_FEATURE.includes(ddbFeature.originalName)
        ) {
          featureSystem.activities = choiceSystem.activities;
        } else if (ddbFeature.enricher.mergeChoiceActivities) {
          // the parent's enricher built the primary activity; keep the option's own actions
          // beside it, letting a same-named parent activity win over DDB's copy. A companion
          // option's summon folds into the parent's summon rather than sitting beside it.
          const summonsFolded = DDBChoiceFeature.foldChoiceSummons(featureSystem.activities, choiceSystem.activities);
          const parentNames = new Set(Object.values(featureSystem.activities).map((a) => a.name));
          for (const [id, activity] of Object.entries(choiceSystem.activities)) {
            if (summonsFolded && activity.type === "summon") continue;
            if (activity.name && parentNames.has(activity.name)) continue;
            featureSystem.activities[id] = activity;
          }
        }
        if ((ddbFeature.data.effects?.length ?? 0) === 0
          || DDBChoiceFeature.OVERRIDE_CHOICE_FEATURE.includes(ddbFeature.originalName)
        ) {
          ddbFeature.data.effects = choiceFeature.data.effects;
        }
        if (["", null, undefined].includes(featureSystem.uses?.max)
          || DDBChoiceFeature.OVERRIDE_CHOICE_FEATURE.includes(ddbFeature.originalName)
        ) {
          featureSystem.uses = choiceSystem.uses;
        }
        DDBEffectImporter.mergeStandaloneEffects(ddbFeature.data, choiceFeature.data);
        if (foundry.utils.hasProperty(choiceFeature.data, "flags.ddbimporter.dndbeyond.choice")) {
          foundry.utils.setProperty(
            ddbFeature.data,
            "flags.ddbimporter.dndbeyond.choice",
            choiceFeature.data.flags.ddbimporter?.dndbeyond?.choice,
          );
        }
        // a choice parent's build never reaches its enricher's cleanup, and the option's DDB
        // actions only arrive here, so a merging enricher tidies the combined document now
        if (ddbFeature.enricher.mergeChoiceActivities) await ddbFeature.enricher.cleanup();
      } else if (ddbFeature.isCompanionFeatureOption || ddbFeature.isCompanionFeature) {
        logger.debug(`Merging Choice Feature ${choiceFeature.data.name} into companion parent feature ${ddbFeature.originalName}`);
        DDBChoiceFeature.foldChoiceSummons(
          (ddbFeature.data.system as I5eFeatSystemData).activities,
          (choiceFeature.data.system as I5eFeatSystemData).activities,
        );
      } else {
        logger.debug(`Adding Choice Feature ${choiceFeature.data.name} as a separate feature for ${ddbFeature.originalName}`);
        features.push(choiceFeature.data);
      }
    }

    return features;
  }

}
