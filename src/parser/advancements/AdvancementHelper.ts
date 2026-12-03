import { parseWeaponMastery } from "../lib/WeaponMastery";
import { DICTIONARY } from "../../config/_module";
import { utils, logger, CompendiumHelper, DDBToolProficiencies, SystemHelpers } from "../../lib/_module";
import { AutoEffects } from "../enrichers/effects/_module";
import { DDBBasicActivity } from "../activities/_module";
import { DDBModifiers, DDBDataUtils, SpeciesLineage } from "../lib/_module";
import AdvancementWrapper from "./AdvancementWrapper";
import AdvancementBuilder from "./AdvancementBuilder";
import type CharacterFeatureFactory from "../features/CharacterFeatureFactory";

type TraitAdvancement = dnd5e.types.Advancement.OfType<"Trait">;

function htmlToText(html: string) {
  // keep html brakes and tabs
  return html.replace(/<\/td>/g, "\n")
    .replace(/<\/table>/g, "\n")
    .replace(/<\/tr>/g, "\n")
    .replace(/<\/p>/g, "\n")
    .replace(/<\/div>/g, "\n")
    .replace(/<\/h>/g, "\n")
    .replace(/<br>/g, "\n")
    .replace(/<br( )*\/>/g, "\n")
    .replace(/<[A-Za-z/][^<>]*>/g, "");
}

interface IAdvancementHelper {
  ddbData: IDDBData;
  type: string;
  dictionary?: IDDBClassSkillDictionary;
  isMuncher?: boolean;
  isSubclass?: boolean;
}

export default class AdvancementHelper {
  isMuncher: boolean;
  ddbData: IDDBData;
  type: string;
  isSubclass: boolean;
  dictionary: IDDBClassSkillDictionary;

  constructor({ ddbData, type, dictionary, isMuncher = false, isSubclass = false }: IAdvancementHelper) {
    this.ddbData = ddbData;
    this.type = type;
    this.isMuncher = isMuncher;
    this.dictionary = dictionary ?? {
      name: "Generic",
      multiclassSkill: 0,
      multiclassTool: 0,
    };
    this.isSubclass = isSubclass;
  }

  // the dnd5e AssignmentType-derived updateSource parameter types collapse to
  // unusable shapes (e.g. `identifier?: null`), so expose a looser overload.
  // The `_id: string` intersection is needed because the fvtt-types field types
  // leave `_id` as an unresolved InitializedType; AdvancementWrapper always
  // exposes a string `_id` at runtime.
  static createAdvancement<T>(AdvancementClass: new () => T): T & { _id: string } {
    try {
      return new AdvancementWrapper(AdvancementClass) as unknown as T & { _id: string; updateSource: (data: Record<string, unknown>) => void };
    } catch (error) {
      logger.error("Error creating advancement:", {
        AdvancementClass,
        error,
      });
      throw error;
    }
  }

  static stripDescription(description: string): string {
    const descriptionReplaced = description
      // processed descriptions carry reference links (the Minor &Reference[ill]{Illusion} cantrip)
      .replaceAll(/(?:&amp;|[&@])\w+\[[^\]]*\]\{([^}]*)\}/g, "$1")
      .replaceAll(/<br \/>(?:\s*)*/g, "<br />\n")
      .replaceAll(/<\/p>(?:\s*)*/g, "</p>\n")
      .replaceAll(/<\/dt>(?:\s*)*<dt>/g, "</dt>\n<dt>");
    // console.warn(descriptionReplaced);
    return htmlToText(descriptionReplaced);
    // return utils.stripHtml(descriptionReplaced, true);
  }

  /**
   * "You can replace" / "whenever you gain a level" choices: replacement is offered at every level
   * above the one the feature grants the choice at, never at that level itself (nothing to replace yet).
   */
  static getChoiceReplacements(description: string, lowestLevel: number, choices: TI5eAdvItemChoiceConfigChoices = {}, forceReplace = false): TI5eAdvItemChoiceConfigChoices {
    const replaceRegex = /you can replace(?! one of your attacks)/i;
    const replace = replaceRegex.test(description);

    if (replace || forceReplace) {
      for (const level of utils.arrayRange(20, 1, 1)) {
        if (parseInt(String(level)) <= parseInt(String(lowestLevel))) continue;
        foundry.utils.setProperty(choices, `${level}.replacement`, true);
      }
    } else {
      for (const level of Object.keys(choices)) {
        foundry.utils.setProperty(choices, `${level}.replacement`, false);
      }
    }

    return choices;
  }

  static hasScaleConfiguration(
    advancement: I5eAdvancement,
  ): advancement is I5eAdvancementScaleValue & { configuration: I5eAdvScaleValueConfig & { scale: Record<string, I5eAdvScaleValueEntry> } } {
    return !!advancement.configuration
      && typeof advancement.configuration === "object"
      && "scale" in advancement.configuration;
  }

  getSkillChoicesFromOptions(feature: TAdvancementFeatureDefinitions, level: number, proficiencyFeatures: TAdvancementFeatureDefinitions[] = []) {
    const skillsChosen = new Set<string>();
    const skillChoices = new Set<string>();

    const choiceDefinitions = this.ddbData.character.choices.choiceDefinitions;

    (this.ddbData.character.choices as Record<string, any>)[this.type].filter((choice: any) =>
      // check all features
      ((feature === null && proficiencyFeatures.some((f) => f.id === choice.componentId && "requiredLevel" in f && f.requiredLevel === level))
      // check specific feature
       || (feature && feature.id === choice.componentId && "requiredLevel" in feature && feature.requiredLevel === level))
      && choice.subType === 1
      && choice.type === 2,
    ).forEach((choice: any) => {
      const optionChoice = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
      if (!optionChoice) return;
      const option = optionChoice.options.find((option) => option.id === choice.optionValue);
      if (!option) return;
      const smallChosen = DICTIONARY.actor.skills.find((skill) => skill.label === option.label);
      if (smallChosen) skillsChosen.add(smallChosen.name);
      const optionNames = optionChoice.options.filter((option) =>
        DICTIONARY.actor.skills.some((skill) => skill.label === option.label)
        && choice.optionIds.includes(option.id),
      ).map((option) =>
        DICTIONARY.actor.skills.find((skill) => skill.label === option.label)!.name,
      );
      optionNames.forEach((skill) => {
        skillChoices.add(skill);
      });
    });

    return {
      chosen: Array.from(skillsChosen),
      choices: Array.from(skillChoices),
    };
  }

  /**
   * The skills a background grants outright, read from the rules defaults DDB keeps on its skill
   * choices whether or not they are picked. Each fixed skill is a choice with a single default;
   * "X or Y" choices list their whole pool as defaults, so any such choice returns [].
   */
  getBackgroundSkillDefaults(feature: TAdvancementFeatureDefinitions): string[] {
    const defaults = new Set<string>();
    const choices = ((this.ddbData.character.choices as Record<string, any>).background ?? []).filter((choice: any) =>
      feature.id === choice.componentId
      && choice.subType === 1
      && choice.type === 2,
    );
    for (const choice of choices) {
      const skills = (choice.defaultSubtypes ?? [])
        .map((label: string) => DICTIONARY.actor.skills.find((s) => s.label === label)?.name)
        .filter((name: string | undefined): name is string => !!name);
      // tool choices share this choice type; their defaults resolve to no skill
      if (skills.length === 0) continue;
      if (skills.length > 1) return [];
      defaults.add(skills[0]);
    }
    return Array.from(defaults);
  }

  /**
   * A background's open skill picks: skill choices with no rules default ("two skills of your
   * choice", "Survival, choose one"). The pool is the choice's own options, or any skill when it
   * offers every skill. Tool choices share the choice type; their options are not skills.
   */
  getBackgroundOpenSkillChoices(feature: TAdvancementFeatureDefinitions): { count: number; pool: string[] } {
    const choiceDefinitions = this.ddbData.character.choices.choiceDefinitions ?? [];
    const choices = ((this.ddbData.character.choices as Record<string, any>).background ?? []).filter((choice: any) =>
      feature.id === choice.componentId
      && choice.subType === 1
      && choice.type === 2
      && (choice.defaultSubtypes ?? []).length === 0,
    );
    let count = 0;
    const pool = new Set<string>();
    for (const choice of choices) {
      const definition = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
      const labels = (definition?.options ?? [])
        .filter((option) => (choice.optionIds ?? []).includes(option.id))
        .map((option) => option.label);
      const skills = labels
        .map((label) => DICTIONARY.actor.skills.find((s) => s.label === label)?.name)
        .filter((name): name is T5eSkillKey => !!name);
      if (skills.length === 0 || skills.length !== labels.length) continue;
      count += 1;
      if (skills.length === DICTIONARY.actor.skills.length) pool.add("*");
      else skills.forEach((skill) => pool.add(skill));
    }
    return { count, pool: pool.has("*") ? ["*"] : Array.from(pool) };
  }

  /** The text of a background's "Skill Proficiencies:" line, or null when it has none. */
  static backgroundSkillLine(description: string): string | null {
    const text = AdvancementHelper.stripDescription(description).replace(/\s/g, " ");
    return text.match(/Skill Proficiencies:\s*(.*?)(?:$|\.$|\w+:)/im)?.[1] ?? null;
  }

  getToolChoicesFromOptions(feature: TAdvancementFeatureDefinitions, level: number) {
    const toolsChosen = new Set<string>();
    const toolChoices = new Set<string>();
    const toolDefaults = new Set<string>();
    const defaultPools: string[][] = [];
    let count = 0;

    const choiceDefinitions = this.ddbData.character.choices.choiceDefinitions;

    (this.ddbData.character.choices as Record<string, any>)[this.type].filter((choice: any) =>
      feature.id === choice.componentId
      // backgrounds have no requiredLevel, so match those at any level
      && (!("requiredLevel" in feature) || feature.requiredLevel === level)
      && choice.subType === 1
      && choice.type === 2,
    ).forEach((choice: any) => {
      const optionChoice = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
      if (!optionChoice) return;
      const option = optionChoice.options.find((option) => option.id === choice.optionValue);
      const smallChosen = option
        ? DICTIONARY.actor.proficiencies.find((prof) =>
          prof.type === "Tool"
          && prof.name === option.label
          && prof.baseTool,
        )
        : undefined;
      // the find above requires a truthy baseTool, so this narrows types only
      if (smallChosen?.baseTool) {
        const toolStub = smallChosen.toolType === ""
          ? smallChosen.baseTool
          : `${smallChosen.toolType}:${smallChosen.baseTool}`;
        toolsChosen.add(toolStub);
      }
      const optionNames = optionChoice.options
        .filter((option) =>
          DICTIONARY.actor.proficiencies.some((prof) => prof.type === "Tool" && prof.name === option.label && prof.baseTool)
          && choice.optionIds.includes(option.id),
        )
        .map((option) =>
          DICTIONARY.actor.proficiencies.find((prof) => prof.type === "Tool" && prof.name === option.label),
        );
      // only count choice entries that actually resolve to tools (skip skill choices)
      if (optionNames.length > 0) count += 1;
      optionNames.forEach((tool) => {
        // the filter above guarantees a matching base tool exists; skip anything without one
        if (!tool?.baseTool) return;
        const toolStub = tool.toolType === ""
          ? tool.baseTool
          : `${tool.toolType}:${tool.baseTool}`;
        toolChoices.add(toolStub);
      });
      // the rules default for this choice (DDB keeps this even when the modifier is
      // dropped because the default is already owned elsewhere); skill defaults won't
      // match a tool proficiency so they are naturally excluded. A choice listing
      // several defaults is DDB's "one of these" pick (Grounded's artisan's tools,
      // Carouser's gaming set), not a grant of each.
      const choiceDefaults = new Set<string>();
      (choice.defaultSubtypes ?? []).forEach((label: string) => {
        const prof = DICTIONARY.actor.proficiencies.find((p) =>
          p.type === "Tool" && p.name === label && p.baseTool);
        // the find above requires a truthy baseTool, so this narrows types only
        if (prof?.baseTool) {
          choiceDefaults.add(prof.toolType === "" ? prof.baseTool : `${prof.toolType}:${prof.baseTool}`);
        }
      });
      if (choiceDefaults.size === 1) choiceDefaults.forEach((stub) => toolDefaults.add(stub));
      else if (choiceDefaults.size > 1) defaultPools.push(Array.from(choiceDefaults));
    });

    return {
      chosen: Array.from(toolsChosen),
      choices: Array.from(toolChoices),
      defaults: Array.from(toolDefaults),
      defaultPools,
      count,
    };
  }

  /**
   * Collapse a tool pool that lists every tool of one group ("game:card", "game:chess",
   * "game:dice") into that group's wildcard ("game:*"). Other pools are returned as is.
   */
  static collapseToolPool(stubs: string[]): string[] {
    const groups = new Set(stubs.map((stub) => (stub.includes(":") ? stub.split(":")[0] : "")));
    if (groups.size !== 1) return stubs;
    const [group] = groups;
    if (group === "") return stubs;
    const groupTools = DICTIONARY.actor.proficiencies
      .filter((prof) => prof.type === "Tool" && prof.toolType === group && prof.baseTool)
      .map((prof) => `${group}:${prof.baseTool}`);
    return groupTools.every((stub) => stubs.includes(stub)) ? [`${group}:*`] : stubs;
  }

  getLanguageChoicesFromOptions(feature: TAdvancementFeatureDefinitions, level: number) {
    const languagesChosen = new Set<string>();
    const languageChoices = new Set<string>();

    const choiceDefinitions = this.ddbData.character.choices.choiceDefinitions;

    (this.ddbData.character.choices as Record<string, any>)[this.type].filter((choice: any) =>
      feature.id === choice.componentId
      && "requiredLevel" in feature && feature.requiredLevel === level
      && choice.subType === 3
      && choice.type === 2,
    ).forEach((choice: any) => {
      const optionChoice = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
      if (!optionChoice) return;
      const option = optionChoice.options.find((option) => option.id === choice.optionValue);
      if (!option) return;
      // grouped keys ("standard:sign"), as the modifier path builds them: callers prefix "languages:"
      const languageKey = (lang: { value: string; advancement?: string | null }) => SystemHelpers.languageTraitKey(lang);
      const smallChosen = DICTIONARY.actor.languages.find((lang) => lang.name === option.label);
      if (smallChosen) languagesChosen.add(languageKey(smallChosen));
      const optionNames = optionChoice.options.filter((option) =>
        DICTIONARY.actor.languages.find((lang) => lang.name === option.label)
        && choice.optionIds.includes(option.id),
      ).map((option) =>
        languageKey(DICTIONARY.actor.languages.find((lang) => lang.name === option.label)!),
      );
      optionNames.forEach((skill) => {
        languageChoices.add(skill);
      });
    });

    return {
      chosen: Array.from(languagesChosen),
      choices: Array.from(languageChoices),
    };
  }

  getChoicesFromOptions(feature: TAdvancementFeatureDefinitions, type: string, level: number, choiceType: string | null = null) {
    const chosen = new Set<string>();
    const choices = new Set<string>();

    const choiceDefinitions = this.ddbData.character.choices.choiceDefinitions;

    (this.ddbData.character.choices as Record<string, any>)[choiceType ?? this.type].filter((choice: any) => {
      return feature.id === choice.componentId
        && "requiredLevel" in feature && feature.requiredLevel === level
        && choice.subType === 1
        && choice.type === 2;
    }).forEach((choice: any) => {
      const optionChoice = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
      if (!optionChoice) return;
      const option = optionChoice.options.find((option) => option.id === choice.optionValue);
      if (!option) return;
      const smallChosen = DICTIONARY.actor.proficiencies.find((prof) => prof.type === type && prof.name === option.label);
      if (smallChosen?.foundryValue !== undefined) {
        const stub = smallChosen.advancement === ""
          ? smallChosen.foundryValue
          : `${smallChosen.advancement}:${smallChosen.foundryValue}`;
        chosen.add(stub);
      }
      const optionNames = optionChoice.options
        .filter((option) =>
          DICTIONARY.actor.proficiencies.some((prof) => prof.type === type && prof.name === option.label)
          && choice.optionIds.includes(option.id),
        )
        .map((option) =>
          DICTIONARY.actor.proficiencies.find((prof) => prof.type === type && prof.name === option.label),
        );
      optionNames.forEach((prof) => {
        // the filter above guarantees a matching proficiency exists; skip any without a foundry value
        if (prof?.foundryValue === undefined) return;
        const stub = prof.advancement === ""
          ? prof.foundryValue
          : `${prof.advancement}:${prof.foundryValue}`;
        choices.add(stub);
      });
    });

    return {
      chosen: Array.from(chosen),
      choices: Array.from(choices),
    };
  }

  getExpertiseChoicesFromOptions(feature: TAdvancementFeatureDefinitions, level: number) {
    const skillsChosen = new Set<string>();
    const skillChoices = new Set<string>();
    const toolsChosen = new Set<string>();
    const toolChoices = new Set<string>();

    const choiceDefinitions = this.ddbData.character.choices.choiceDefinitions;

    (this.ddbData.character.choices as Record<string, any>)[this.type].filter((choice: any) =>
      feature.id === choice.componentId
      && "requiredLevel" in feature && feature.requiredLevel === level
      && choice.subType === 2
      && choice.type === 2,
    ).forEach((choice: any) => {
      const optionChoice = choiceDefinitions.find((selection) => selection.id === `${choice.componentTypeId}-${choice.type}`);
      if (!optionChoice) return;
      const option = optionChoice.options.find((option) => option.id === choice.optionValue);
      if (!option) return;
      const smallChosenSkill = DICTIONARY.actor.skills.find((skill) => skill.label === option.label);
      if (smallChosenSkill) skillsChosen.add(smallChosenSkill.name);
      const smallChosenTool = DICTIONARY.actor.proficiencies.find((p) => p.type === "Tool" && p.name === option.label);
      if (smallChosenTool?.baseTool) toolsChosen.add(smallChosenTool.baseTool);

      const skillOptionNames = optionChoice.options.filter((option) =>
        DICTIONARY.actor.skills.some((skill) => skill.label === option.label)
        && choice.optionIds.includes(option.id),
      ).map((option) =>
        DICTIONARY.actor.skills.find((skill) => skill.label === option.label)!.name,
      );
      skillOptionNames.forEach((skill) => {
        skillChoices.add(skill);
      });

      const toolOptionNames = optionChoice.options.filter((option) =>
        DICTIONARY.actor.proficiencies.find((p) => p.type === "Tool" && p.name === option.label)
        && choice.optionIds.includes(option.id),
      ).map((option) =>
        DICTIONARY.actor.proficiencies.find((p) => p.type === "Tool" && p.name === option.label)!.baseTool,
      ).filter((tool) => tool !== undefined && tool !== null);
      toolOptionNames.forEach((tool) => {
        toolChoices.add(tool);
      });
    });

    return {
      skills: {
        chosen: Array.from(skillsChosen),
        choices: Array.from(skillChoices),
      },
      tools: {
        chosen: Array.from(toolsChosen),
        choices: Array.from(toolChoices),
      },
    };
  }

  static advancementUpdate(advancement: TraitAdvancement, { pool = [] as any[], chosen = [] as any[], count = 0, grants = [] as any[] } = {}) {
    if (grants.length > 0) {
      advancement.updateSource({
        configuration: {
          grants,
        },
        value: {
          chosen: grants,
        },
      });
    }
    if (pool.length > 0) {
      advancement.updateSource({
        configuration: {
          choices: [{
            count: count === 0 ? undefined : count,
            pool,
          }],
        },
      });
    }

    if (chosen.length > 0) {
      // a DDB grant can arrive as both a modifier and a choice (or twice as modifiers); chosen is a set
      advancement.updateSource({
        value: {
          chosen: [...new Set(chosen)],
        },
      });
    }
  }

  getSaveAdvancement({feature, mods, availableToMulticlass, level}: IAdvancementGetterOptions): TraitAdvancement | null {
    // Diamond Soul ships one "saving-throws" modifier for proficiency in every save
    const allSaves = DDBModifiers.filterModifiers(mods, "proficiency", { subType: "saving-throws" }).length > 0;
    const updates = DICTIONARY.actor.abilities
      .filter((ability) => {
        return allSaves || DDBModifiers.filterModifiers(mods, "proficiency", { subType: `${ability.long}-saving-throws` }).length > 0;
      })
      .map((ability) => `saves:${ability.value}`);

    // Unfettered Mind, Elegant Courtier, Iron Mind: "choose-a-saving-throw" style modifiers are
    // a pick of any save rather than a grant
    const chooseCount = mods.filter((mod) =>
      mod.type === "proficiency" && (mod.subType ?? "").startsWith("choose-") && (mod.subType ?? "").includes("saving-throw"),
    ).length;

    if (updates.length === 0 && chooseCount === 0) return null;

    const allowReplacements = [
      "you instead gain saving throw proficiency with one ability in which",
      "instead gain proficiency in",
    ]
      .some((text) => feature.description.includes(text));

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);
    const update: I5eAdvancementTrait = {
      classRestriction: (level > 1 || this.isSubclass)
        ? ""
        : availableToMulticlass ? "secondary" : "primary",
      configuration: {
        grants: updates,
        allowReplacements,
        ...(chooseCount > 0 ? { choices: [{ count: chooseCount, pool: ["saves:*"] }] } : {}),
      },
      level: level,
    };
    advancement.updateSource(update as any);

    // add selection
    if (updates.length > 0) {
      const chosenUpdate: I5eAdvancementTrait = {
        value: {
          chosen: updates,
        },
      };
      advancement.updateSource(chosenUpdate as any);
    }

    return advancement;

  }

  static isBaseProficiency(feature: any) {
    return feature.name === "Proficiencies" || (feature.name.startsWith("Core") && feature.name.endsWith("Traits"));
  }

  /**
   * Feature-named "-proficiency" subtypes that DDB uses for a skill pick (their feature text lists
   * the skills). The slug alone cannot tell these from feature-named weapon or tool picks
   * ("choose-bladesinger-proficiency" is a weapon), so they are listed.
   */
  static SKILL_CHOICE_PROFICIENCY_SLUGS = new Set([
    "enchanter-proficiency",
    "choose-banneret-proficiency",
    "choose-a-nightwatcher-proficiency",
    "choose-primal-lore-proficiency",
    "choose-genies-splendor-proficiency",
    "choose-dhakaani-ghaaldar-proficiency",
  ]);

  /** Open picks that may be a skill or something else; imported as an open skill choice. */
  static MIXED_SKILL_CHOICE_SLUGS = new Set(["choose-a-skill-or-tool", "choose-a-skill-tool-or-weapon"]);

  /** Words in a choose subtype that name no skill: "choose-a-skill", "choose-nature-or-survival". */
  static #CHOOSE_NOISE = new Set(["choose", "a", "an", "or", "and", "the", "proficiency", "skill", "skills"]);

  /**
   * A DDB proficiency modifier whose subtype is a skill choice rather than a named skill:
   * - an open pick, "choose-a-skill" or "choose-a-<class>-skill[-proficiency]";
   * - a feature pick ending "-skill", e.g. "magical-knowledge-skill";
   * - a named list whose every word is a skill, e.g. "choose-nature-or-survival";
   * - one of the listed feature-named or mixed slugs above.
   * Anything else ("choose-cooks-utensils-or-herbalism-kit", "choose-a-kensei-tool",
   * "choose-an-iron-mind-saving-throw") is not a skill choice.
   */
  static isSkillChoiceSubType(subType: string | null | undefined): boolean {
    const slug = (subType ?? "").toLowerCase();
    if (slug === "") return false;
    if (AdvancementHelper.SKILL_CHOICE_PROFICIENCY_SLUGS.has(slug) || AdvancementHelper.MIXED_SKILL_CHOICE_SLUGS.has(slug)) return true;
    if ((/^choose-an?-(?:[a-z-]+-)?skill(?:-proficiency)?$/).test(slug)) return true;
    if (!slug.startsWith("choose-")) return (/-skill(?:-proficiency)?$/).test(slug);
    const { skills, leftover } = AdvancementHelper.#parseChooseSubType(slug);
    return skills.length > 0 && leftover.length === 0;
  }

  /**
   * The skills a choice subtype names, e.g. "choose-deception-insight-or-perception" ->
   * ["dec", "ins", "prc"]. Multi-word skills are matched greedily on their slug tokens;
   * "slight-of-hand" is a DDB typo for Sleight of Hand. An open choice names nothing.
   */
  static skillsFromChooseSubType(subType: string | null | undefined): string[] {
    return AdvancementHelper.#parseChooseSubType(subType).skills;
  }

  /** The skills a choose subtype names, and the words left over that are not skills. */
  static #parseChooseSubType(subType: string | null | undefined): { skills: string[]; leftover: string[] } {
    const tokens = (subType ?? "").toLowerCase().replace("slight-of-hand", "sleight-of-hand").split("-")
      .filter((token) => token !== "" && !AdvancementHelper.#CHOOSE_NOISE.has(token));
    const skills: string[] = [];
    const leftover: string[] = [];
    for (let i = 0; i < tokens.length; i++) {
      let matched = false;
      for (const width of [3, 2, 1]) {
        const slug = tokens.slice(i, i + width).join("-");
        const skill = DICTIONARY.actor.skills.find((s) => s.subType === slug);
        if (skill) {
          if (!skills.includes(skill.name)) skills.push(skill.name);
          i += width - 1;
          matched = true;
          break;
        }
      }
      if (!matched) leftover.push(tokens[i]);
    }
    return { skills, leftover };
  }


  getSkillAdvancement({ mods, feature, availableToMulticlass = undefined, level }: IAdvancementGetterOptions): TraitAdvancement | null {
    const baseProficiency = AdvancementHelper.isBaseProficiency(feature);
    const skillsFromMods = mods
      .filter((mod) =>
        DICTIONARY.actor.skills.find((s) => s.label === mod.friendlySubtypeName),
      )
      .map((mod) =>
        DICTIONARY.actor.skills.find((s) => s.label === mod.friendlySubtypeName)!.name,
      );

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);

    const parsedSkills = AdvancementHelper.parseHTMLSkills(feature.description);
    const chosenSkills = this.getSkillChoicesFromOptions(feature, level);

    // A background's fixed skills are structured as its choices' defaults, which win over the
    // "Skill Proficiencies:" text: DDB has copied that block from another background before
    // (Bejeweled Conclave Spy carries Agent of the Ninth Quill's), and some descriptions have no
    // such line at all. Its remaining skill choices without a default are open picks.
    if (this.type === "background") {
      const textChoice = parsedSkills.choices.length > 0 || parsedSkills.number > 0;
      if (!textChoice) {
        const defaults = this.getBackgroundSkillDefaults(feature);
        if (defaults.length > 0) parsedSkills.grants = defaults;
        const open = this.getBackgroundOpenSkillChoices(feature);
        // a skill line that names only fixed skills outranks a stray DDB choice (Steinhardt's
        // Inquisitor carries an Arcane Archer lore pick its text never mentions)
        const skillLine = AdvancementHelper.backgroundSkillLine(feature.description);
        if (open.count > 0 && (skillLine === null || (/\bchoose\b|\bchoice\b/i).test(skillLine))) {
          parsedSkills.number = open.count;
          parsedSkills.choices = open.pool;
        }
      }
    }

    const count = this.isMuncher && availableToMulticlass && baseProficiency
      ? this.dictionary.multiclassSkill
      : (parsedSkills.number > 0 || parsedSkills.grants.length > 0)
        ? parsedSkills.number
        : baseProficiency && availableToMulticlass
          ? this.dictionary.multiclassSkill
          : mods.length;

    // console.warn(`Parsing skill advancement for level ${level}`, {
    //   availableToMulticlass,
    //   level,
    //   feature,
    //   mods,
    //   parsedSkills,
    //   chosenSkills,
    //   count,
    //   skillsFromMods,
    // });

    if (count === 0 && parsedSkills.grants.length === 0) return null;

    const classRestriction = availableToMulticlass === undefined || this.isSubclass
      ? undefined
      : level > 1 ? "" : availableToMulticlass ? "secondary" : "primary";

    const advancementName = !baseProficiency && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
      ? feature.name
      : "Skill Proficiencies";

    const update: I5eAdvancementTrait = {
      name: advancementName,
      classRestriction,
      configuration: {
        allowReplacements: true,
      },
      level,
    };
    advancement.updateSource(update as any);

    // a choice the description parser could not read still carries its options in the DDB
    // subtype ("choose-nature-or-survival"); an open choice ("choose-a-skill") is any skill
    const chooseMods = mods.filter((mod) => mod.type === "proficiency" && AdvancementHelper.isSkillChoiceSubType(mod.subType));
    const subTypeSkills = chooseMods.flatMap((mod) => AdvancementHelper.skillsFromChooseSubType(mod.subType));
    const openChoice = chooseMods.some((mod) => AdvancementHelper.skillsFromChooseSubType(mod.subType).length === 0);
    const modPool = openChoice
      ? ["*"]
      : [...new Set([...skillsFromMods, ...subTypeSkills])];

    const pool = parsedSkills.choices.length > 0 || parsedSkills.grants.length > 0
      // a mixed pick carries its other pools as full trait keys ("tool:*")
      ? parsedSkills.choices.map((skill) => (skill.includes(":") ? skill : `skills:${skill}`))
      : modPool.map((choice) => `skills:${choice}`);

    const chosen = this.isMuncher || chosenSkills.chosen.length > 0
      ? [...new Set(chosenSkills.chosen.map((choice) => `skills:${choice}`)
        .concat(parsedSkills.grants.map((grant) => `skills:${grant}`)))]
      : skillsFromMods.map((choice) => `skills:${choice}`);

    const grants = [];
    if (this.isMuncher && availableToMulticlass && baseProficiency && pool.length > 0) {
      grants.push(...skillsFromMods.map((choice) => `skills:${choice}`));
    } else {
      grants.push(...parsedSkills.grants.map((grant) => `skills:${grant}`));
    }

    // console.warn(`Skills`, {
    //   level,
    //   feature,
    //   mods,
    //   skillsFromMods,
    //   parsedSkills,
    //   chosenSkills,
    //   count,
    // });

    AdvancementHelper.advancementUpdate(advancement, {
      pool,
      chosen,
      count,
      grants,
    });

    // console.warn("Final skill advancement", {
    //   advancement
    // });

    return advancement;
  }


  getLanguageAdvancement(mods: IModifiersMod[], feature: TAdvancementFeatureDefinitions, level: number): TraitAdvancement | null {
    const languagesMods = DDBModifiers.filterModifiers(mods, "language");

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);

    const parsedLanguages = AdvancementHelper.parseHTMLLanguages(feature.description);
    const chosenLanguages = this.getLanguageChoicesFromOptions(feature, level);

    const languagesFromMods = languagesMods
      .filter((mod) => DICTIONARY.actor.languages.find((lang) => lang.name === mod.friendlySubtypeName))
      .map((mod) => {
        // guaranteed by the identical find in the filter above
        const language = DICTIONARY.actor.languages.find((lang) => lang.name === mod.friendlySubtypeName)!;
        return SystemHelpers.languageTraitKey(language);
      });

    const count = parsedLanguages.number > 0 || parsedLanguages.grants.length > 0
      ? parsedLanguages.number !== 0
        ? parsedLanguages.number
        : 1
      : languagesMods.length;

    // console.warn(`Languages`, {
    //   i: level,
    //   languageFeature: feature,
    //   mods,
    //   languagesMods,
    //   parsedLanguages,
    //   chosenLanguages,
    //   languagesFromMods,
    //   languageCount: count,
    // });

    if (count === 0 && parsedLanguages.grants.length === 0) return null;

    const pool = parsedLanguages.choices.length > 0 || parsedLanguages.grants.length > 0
      ? parsedLanguages.choices.map((choice) => `languages:${choice}`)
      : languagesFromMods.map((choice) => `languages:${choice}`);

    const chosen = this.isMuncher || chosenLanguages.chosen.length > 0
      ? chosenLanguages.chosen.map((choice) => `languages:${choice}`)
        .concat(parsedLanguages.grants.map((grant) => `languages:${grant}`))
      : languagesFromMods.map((choice) => `languages:${choice}`);

    const update: I5eAdvancementTrait = {
      name: feature.name && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
        ? feature.name
        : "Languages",
      configuration: {
        allowReplacements: true,
      },
      level: level,
    };
    advancement.updateSource(update as any);

    AdvancementHelper.advancementUpdate(advancement, {
      pool,
      chosen,
      count: count,
      grants: parsedLanguages.grants.map((grant) => `languages:${grant}`),
    });

    if (parsedLanguages.extraChoices?.length) {
      const choices = (advancement.toObject().configuration as I5eAdvTraitConfig).choices ?? [];
      advancement.updateSource({
        configuration: {
          choices: [
            ...parsedLanguages.extraChoices.map((choice) => ({
              count: choice.count,
              pool: choice.pool.map((key) => `languages:${key}`),
            })),
            ...choices,
          ],
        },
      });
    }

    return advancement;
  }


  getToolAdvancement({ mods, feature, availableToMulticlass = undefined, level }: IAdvancementGetterOptions): TraitAdvancement | null {
    const baseProficiency = AdvancementHelper.isBaseProficiency(feature);
    const proficiencyMods = DDBModifiers.filterModifiers(mods, "proficiency");
    const toolMods = proficiencyMods
      .filter((mod) =>
        DICTIONARY.actor.proficiencies
          .some((prof) => prof.type === "Tool" && prof.name === mod.friendlySubtypeName),
      );

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);

    const parsedTools = AdvancementHelper.parseHTMLTools(feature.description);
    const chosenTools = this.getToolChoicesFromOptions(feature, level);

    const toolsFromMods = toolMods.map((mod) => {
      const tool = DICTIONARY.actor.proficiencies
        .find((prof) => prof.type === "Tool" && prof.name === mod.friendlySubtypeName && prof.baseTool);
      if (!tool) return null;
      return tool.toolType === ""
        ? tool.baseTool
        : `${tool.toolType}:${tool.baseTool}`;
    }).filter((t) => t !== null);

    const count = this.isMuncher && availableToMulticlass && baseProficiency
      ? this.dictionary.multiclassTool
      : parsedTools.number > 0 || parsedTools.grants.length > 0
        ? parsedTools.number > 0
          ? parsedTools.number
          : 1
        : toolMods.length;

    const classRestriction = availableToMulticlass === undefined || this.isSubclass
      ? undefined
      : level > 1 ? "" : availableToMulticlass ? "secondary" : "primary";

    // console.warn(`Tools`, {
    //   level,
    //   feature,
    //   mods,
    //   proficiencyMods,
    //   toolMods,
    //   parsedTools,
    //   chosenTools,
    //   toolsFromMods,
    //   count,
    // });

    if (count === 0 && parsedTools.grants.length === 0) return null;

    const pool = parsedTools.choices.length > 0 || parsedTools.grants.length > 0
      ? parsedTools.choices.map((choice) => `tool:${choice}`)
      : toolsFromMods.map((choice) => `tool:${choice}`);

    const chosen = this.isMuncher || chosenTools.chosen.length > 0
      // a pick can repeat a fixed grant (Rewarded's gaming set)
      ? [...new Set(chosenTools.chosen.map((choice) => `tool:${choice}`)
        .concat(parsedTools.grants.map((grant) => `tool:${grant}`)))]
      : toolsFromMods.map((choice) => `tool:${choice}`);

    const grants = [];
    if (this.isMuncher && availableToMulticlass && baseProficiency && pool.length > 0) {
      grants.push(...toolsFromMods.map((choice) => `tool:${choice}`));
    } else {
      grants.push(...parsedTools.grants.map((grant) => `tool:${grant}`));
    }

    const update: I5eAdvancementTrait = {
      name: feature.name && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
        ? feature.name
        : "Tool Proficiencies",
      classRestriction,
      configuration: {
        allowReplacements: true,
      },
      level: level,
    };
    advancement.updateSource(update as any);

    // console.warn("tools", {
    //   pool,
    //   chosen,
    //   count,
    //   grants: parsedTools.grants.map((grant) => `tool:${grant}`),
    // });

    AdvancementHelper.advancementUpdate(advancement, {
      pool,
      chosen,
      count,
      grants,
    });

    return advancement;
  }


  // Build a tool advancement from a background's tool choice when there are no tool
  // modifiers. Most backgrounds grant a single (default) tool via the choice's selected
  // option, so grant that; only fall back to the full option pool when nothing is
  // selected (a genuine unselected choice). Returns null when there is no tool choice.
  getEmptyToolAdvancement({ feature, level }: { feature: TAdvancementFeatureDefinitions; level: number }): TraitAdvancement | null {
    const toolChoices = this.getToolChoicesFromOptions(feature, level);
    if (toolChoices.choices.length === 0) return null;

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);
    const update: I5eAdvancementTrait = {
      name: feature.name && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
        ? feature.name
        : "Tool Proficiencies",
      configuration: {
        allowReplacements: true,
      },
      level: level,
    };
    advancement.updateSource(update as any);

    // prefer the player's actual selection, then the rules defaults; only fall back to
    // the full swap pool when there is neither
    if (toolChoices.chosen.length > 0) {
      // single granted/default tool, swappable via allowReplacements
      AdvancementHelper.advancementUpdate(advancement, {
        grants: toolChoices.chosen.map((choice) => `tool:${choice}`),
      });
    } else if (toolChoices.defaults.length > 0 || toolChoices.defaultPools.length > 0) {
      // single defaults are granted, a choice defaulting to several tools is a pick from them
      AdvancementHelper.advancementUpdate(advancement, {
        grants: toolChoices.defaults.map((choice) => `tool:${choice}`),
      });
      const pickCounts = new Map<string, { count: number; pool: string[] }>();
      for (const stubs of toolChoices.defaultPools) {
        const pool = AdvancementHelper.collapseToolPool(stubs).map((choice) => `tool:${choice}`);
        const key = pool.join("|");
        const existing = pickCounts.get(key);
        if (existing) existing.count += 1;
        else pickCounts.set(key, { count: 1, pool });
      }
      if (pickCounts.size > 0) {
        advancement.updateSource({ configuration: { choices: Array.from(pickCounts.values()) } });
      }
    } else {
      // genuine unselected choice: offer the full pool for the player to pick from
      AdvancementHelper.advancementUpdate(advancement, {
        pool: toolChoices.choices.map((choice) => `tool:${choice}`),
        count: toolChoices.count || 1,
      });
    }

    return advancement;
  }


  getArmorAdvancement({ mods, feature, availableToMulticlass, level }: IAdvancementGetterOptions): TraitAdvancement | null {
    const baseProficiency = AdvancementHelper.isBaseProficiency(feature);
    const proficiencyMods = DDBModifiers.filterModifiers(mods, "proficiency");
    const armorMods = proficiencyMods
      .filter((mod) =>
        DICTIONARY.actor.proficiencies
          .some((prof) => prof.type === "Armor" && prof.name === mod.friendlySubtypeName),
      );

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);

    const parsedArmors = AdvancementHelper.parseHTMLArmorProficiencies(feature.description);
    const chosenArmors = this.getChoicesFromOptions(feature, "Armor", level);

    const armorsFromMods = armorMods.map((mod) => {
      const armor = DICTIONARY.actor.proficiencies
        .find((prof) => prof.type === "Armor" && prof.name === mod.friendlySubtypeName);
      if (!armor) return null;
      return armor.advancement === ""
        ? armor.foundryValue
        : `${armor.advancement}:${armor.foundryValue}`;
    }).filter((a) => a !== null);

    const count = parsedArmors.number > 0 || parsedArmors.grants.length > 0
      ? parsedArmors.number > 0
        ? parsedArmors.number
        : 1
      : armorMods.length;

    // console.warn(`Armor`, {
    //   level,
    //   feature,
    //   mods,
    //   proficiencyMods,
    //   toolMods: armorMods,
    //   parsedArmors,
    //   chosenArmors,
    //   armorsFromMods,
    //   count,
    // });

    if (count === 0 && parsedArmors.grants.length === 0) return null;

    const classRestriction = availableToMulticlass === undefined || this.isSubclass
      ? undefined
      : level > 1 ? "" : availableToMulticlass ? "secondary" : "primary";

    const pool = parsedArmors.choices.length > 0 || parsedArmors.grants.length > 0
      ? parsedArmors.choices.map((choice) => `armor:${choice}`)
      : armorsFromMods.map((choice) => `armor:${choice}`);

    const chosen = this.isMuncher || chosenArmors.chosen.length > 0
      ? chosenArmors.chosen.map((choice) => `armor:${choice}`)
        .concat(parsedArmors.grants.map((grant) => `armor:${grant}`))
      : armorsFromMods.map((choice) => `armor:${choice}`);

    const grants = [];
    if (this.isMuncher && availableToMulticlass && baseProficiency && pool.length > 0) {
      grants.push(...armorsFromMods.map((choice) => `armor:${choice}`));
    } else {
      grants.push(...parsedArmors.grants.map((grant) => `armor:${grant}`));
    }

    const update: I5eAdvancementTrait = {
      name: feature.name && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
        ? feature.name
        : "Armor Training",
      classRestriction,
      configuration: {
        allowReplacements: false,
      },
      level: level,
    };
    advancement.updateSource(update as any);

    // console.warn("armor", {
    //   pool,
    //   chosen,
    //   count,
    //   grants,
    // });

    AdvancementHelper.advancementUpdate(advancement, {
      pool,
      chosen,
      count,
      grants,
    });

    return advancement;
  }


  getWeaponAdvancement(mods: IModifiersMod[], feature: TAdvancementFeatureDefinitions, availableToMulticlass: boolean, level: number) {
    const baseProficiency = AdvancementHelper.isBaseProficiency(feature);
    const proficiencyMods = DDBModifiers.filterModifiers(mods, "proficiency");
    const weaponMods = proficiencyMods
      .filter((mod) =>
        DICTIONARY.actor.proficiencies
          .some((prof) => prof.type === "Weapon" && prof.name === mod.friendlySubtypeName),
      );

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);

    const parsedWeapons = this.isMuncher && availableToMulticlass
      ? { number: 0, choices: [], grants: [] }
      : AdvancementHelper.parseHTMLWeaponProficiencies(feature.description);
    const chosenWeapons = this.getChoicesFromOptions(feature, "Weapon", level);

    const weaponsFromMods = weaponMods.map((mod) => {
      const weapon = DICTIONARY.actor.proficiencies
        .find((prof) => prof.type === "Weapon" && prof.name === mod.friendlySubtypeName);
      if (!weapon) return null;
      return weapon.advancement === ""
        ? weapon.foundryValue
        : `${weapon.advancement}:${weapon.foundryValue}`;
    }).filter((w) => w !== null);

    const count = parsedWeapons.number > 0 || parsedWeapons.grants.length > 0
      ? parsedWeapons.number > 0
        ? parsedWeapons.number
        : 1
      : weaponMods.length;

    // console.warn(`Weapon`, {
    //   level,
    //   feature,
    //   mods,
    //   proficiencyMods,
    //   weaponMods,
    //   parsedWeapons,
    //   chosenWeapons,
    //   weaponsFromMods,
    //   count,
    // });

    if (count === 0 && parsedWeapons.grants.length === 0) return null;

    const classRestriction = availableToMulticlass === undefined || this.isSubclass
      ? undefined
      : level > 1 ? "" : availableToMulticlass ? "secondary" : "primary";

    const pool = parsedWeapons.choices.length > 0 || parsedWeapons.grants.length > 0
      ? parsedWeapons.choices.map((choice) => `weapon:${choice}`)
      : weaponsFromMods.map((choice) => `weapon:${choice}`);


    const chosen = this.isMuncher || chosenWeapons.chosen.length > 0
      ? chosenWeapons.chosen.map((choice) => `weapon:${choice}`)
        .concat(parsedWeapons.grants.map((grant) => `weapon:${grant}`))
      : weaponsFromMods.map((choice) => `weapon:${choice}`);

    const update: I5eAdvancementTrait = {
      name: feature.name && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
        ? feature.name
        : "Weapon Proficiencies",
      classRestriction,
      configuration: {
        mode: "default",
        allowReplacements: false,
      },
      level: level,
    };
    advancement.updateSource(update as any);

    // console.warn("weapons", {
    //   pool,
    //   chosen,
    //   count,
    //   grants: parsedWeapons.grants.map((grant) => `weapon:${grant}`),
    // });

    const grants = [];
    if (this.isMuncher && availableToMulticlass && baseProficiency && pool.length > 0) {
      grants.push(...weaponsFromMods.map((choice) => `weapon:${choice}`));
    } else {
      grants.push(...parsedWeapons.grants.map((grant) => `weapon:${grant}`));
    }

    AdvancementHelper.advancementUpdate(advancement, {
      pool,
      chosen,
      count,
      grants,
    });

    return advancement;
  }

  //   {
  //     "fixedValue": null,
  //     "id": "62627888",
  //     "entityId": 4,
  //     "entityTypeId": 1782728300,
  //     "type": "weapon-mastery",
  //     "subType": "sap-longsword",
  //     "dice": null,
  //     "restriction": "",
  //     "statId": null,
  //     "requiresAttunement": false,
  //     "duration": null,
  //     "friendlyTypeName": "Weapon Mastery",
  //     "friendlySubtypeName": "Sap (Longsword)",
  //     "isGranted": true,
  //     "bonusTypes": [],
  //     "value": null,
  //     "availableToMulticlass": true,
  //     "modifierTypeId": 43,
  //     "modifierSubTypeId": 1942,
  //     "componentId": 1789142,
  //     "componentTypeId": 1088085227,
  //     "tagConstraints": []
  // },

  getWeaponMasteryAdvancement(mods: IModifiersMod[], feature: TAdvancementFeatureDefinitions, level: number) {
    const proficiencyMods = DDBModifiers.filterModifiers(mods, "weapon-mastery");
    const parsedMasteries = proficiencyMods.map((mod) => parseWeaponMastery(mod.friendlySubtypeName))
      .filter((mastery) => mastery !== null);
    const weaponsFromMods = [...new Set(parsedMasteries.map((mastery) => mastery.advancement))];
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);
    const parsedWeapons = AdvancementHelper.parseHTMLWeaponMasteryProficiencies(feature.description);
    const chosenWeapons = this.getChoicesFromOptions(feature, "Weapon", level);

    const count = parsedWeapons.number > 0 || parsedWeapons.grants.length > 0
      ? parsedWeapons.number > 0
        ? parsedWeapons.number
        : 1
      : weaponsFromMods.length;

    // console.warn(`Weapon Mastery`, {
    //   level,
    //   feature,
    //   mods,
    //   proficiencyMods,
    //   weaponMods,
    //   parsedWeapons,
    //   chosenWeapons,
    //   weaponsFromMods,
    //   count,
    // });

    if (count === 0 && parsedWeapons.grants.length === 0) return null;

    const pool = parsedWeapons.choices.length > 0 || parsedWeapons.grants.length > 0
      ? parsedWeapons.choices.map((choice) => `weapon:${choice}`)
      : weaponsFromMods.map((choice) => `weapon:${choice}`);


    const chosen = this.isMuncher || chosenWeapons.chosen.length > 0
      ? chosenWeapons.chosen.map((choice) => `weapon:${choice}`)
        .concat(parsedWeapons.grants.map((grant) => `weapon:${grant}`))
      : weaponsFromMods.map((choice) => `weapon:${choice}`);

    const update: I5eAdvancementTrait = {
      name: feature.name && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
        ? feature.name
        : "Weapon Masteries",
      configuration: {
        mode: "mastery",
        // the long rest swap is a rules note, not an advancement replacement (dnd5e Barbarian/Fighter)
        allowReplacements: false,
      },
      level: level,
    };
    advancement.updateSource(update as any);

    // console.warn("weapons", {
    //   pool,
    //   chosen,
    //   count,
    //   grants: parsedWeapons.grants.map((grant) => `weapon:${grant}`),
    // });

    AdvancementHelper.advancementUpdate(advancement, {
      pool,
      chosen,
      count,
      grants: parsedWeapons.grants.map((grant) => `weapon:${grant}`),
    });

    return advancement;
  }

  /** "Expertise" and the 2024 level-prefixed repeats ("6: Expertise", "9: Expertise") are the class's own pick-two feature. */
  static isExpertiseFeature(name: string): boolean {
    return (/^(\d+: )?Expertise$/).test(name);
  }

  /**
   * Expertise from a feature. With `mods` (the feature's DDB expertise modifiers) the
   * advancement is driven by them: named skills and tools are grants, "choose" modifiers
   * set the count, and a feature with no expertise modifier yields nothing, which is what
   * lets subclass features share a name with a feature that grants none. Without `mods`
   * the classic pick-two shape is kept.
   */
  getExpertiseAdvancement(feature: TAdvancementFeatureDefinitions, level: number, mods: IModifiersMod[] | null = null) {
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);
    const expertiseOptions = this.getExpertiseChoicesFromOptions(feature, level);
    const isExpertise = AdvancementHelper.isExpertiseFeature(feature.name);
    const fixedShape = isExpertise || ["Survivalist", "Scholar"].includes(feature.name);

    const expertiseMods = (mods ?? []).filter((mod) => mod.type === "expertise");
    if (mods && expertiseMods.length === 0 && !fixedShape) return null;

    const modGrants: string[] = [];
    let chooseCount = 0;
    for (const mod of expertiseMods) {
      const skill = DICTIONARY.actor.skills.find((s) => s.label === mod.friendlySubtypeName || s.subType === mod.subType);
      const tool = DICTIONARY.actor.proficiencies.find((p) => p.type === "Tool" && p.name === mod.friendlySubtypeName && p.baseTool);
      if (skill) modGrants.push(`skills:${skill.name}`);
      else if (tool) modGrants.push(`tool:${tool.baseTool}`);
      else chooseCount++;
    }

    const basePool = feature.name === "Survivalist"
      ? ["skills:prc", "skills:nat"]
      : isExpertise
        ? ["skills:*", "tool:thief"]
        : ["skills:*"];

    const grants = feature.name === "Survivalist"
      ? basePool
      : [...new Set(modGrants)];

    const expertiseOptionCount = expertiseOptions.skills.chosen.length + expertiseOptions.tools.chosen.length;
    let count = 2;

    if (feature.name === "Survivalist") count = 0;
    else if (feature.name === "Scholar") count = 1;
    else if (expertiseOptionCount > 0) count = expertiseOptionCount;
    else if (mods && !isExpertise) count = chooseCount;

    // a feature whose expertise is fully granted offers no pick
    const pool = count === 0 && grants.length > 0 && feature.name !== "Survivalist" ? [] : basePool;

    const update: I5eAdvancementTrait = {
      name: feature.name === "Survivalist"
        ? `${feature.name} (Expertise)`
        : isExpertise ? "Expertise" : `${feature.name}`,
      configuration: {
        allowReplacements: false,
        mode: "expertise",
      },
      level: level,
    };
    advancement.updateSource(update as any);

    const chosenSkills = expertiseOptions.skills.chosen.map((skill) => `skills:${skill}`);
    const chosenTools = expertiseOptions.tools.chosen.map((tool) => `tool:${tool}`);
    const chosen = [...new Set([...chosenSkills, ...chosenTools, ...grants])];

    AdvancementHelper.advancementUpdate(advancement, {
      chosen,
      pool,
      count,
      grants,
    });

    return advancement;

  }

  static CONDITION_ID_MAPPING: Record<number, string> = {
    1: "dr",
    2: "di",
    3: "dv",
    4: "ci",
  };

  /** Trait keys ("dr:fire", "ci:poisoned") for the unrestricted damage and condition modifiers. */
  static conditionValuesFromMods(mods: IModifiersMod[]): string[] {
    const conditionsFromMods: string[] = [];
    (["resistance", "immunity", "vulnerability", "immunity"] as TDDBDamageConditionType[]).forEach((condition, i) => {
      const proficiencyMods = DDBModifiers.filterModifiers(mods, condition, { restriction: null });
      const conditionId = i + 1;
      const conditionData = AutoEffects.getGenericConditionAffectData(proficiencyMods, condition, conditionId, true);
      const conditionValues = new Set(conditionData.map((result) => `${AdvancementHelper.CONDITION_ID_MAPPING[conditionId]}:${result.value}`));
      conditionsFromMods.push(...conditionValues);
    });
    return conditionsFromMods;
  }

  getConditionAdvancement(mods: IModifiersMod[], feature: TAdvancementFeatureDefinitions, level: number) {
    const conditionsFromMods = AdvancementHelper.conditionValuesFromMods(mods);

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.TraitAdvancement);

    const parsedConditions = AdvancementHelper.parseHTMLConditions(feature.description);

    const count = parsedConditions.number > 0 || parsedConditions.grants.length > 0
      ? parsedConditions.number > 0
        ? parsedConditions.number
        : 1
      : conditionsFromMods.length;

    if (count === 0 && parsedConditions.grants.length === 0) return null;

    const pool = this.isMuncher || parsedConditions.choices.length > 0 || parsedConditions.grants.length > 0
      ? parsedConditions.choices.map((choice) => choice)
      : conditionsFromMods.map((choice) => choice);

    const chosen = this.isMuncher
      ? parsedConditions.grants.map((grant) => grant)
      : conditionsFromMods.map((choice) => choice);

    const update: I5eAdvancementTrait = {
      name: feature.name && !feature.name.startsWith("Background:") && !feature.name.startsWith("Core ") && !feature.name.startsWith("Proficiencies")
        ? feature.name
        : "",
      configuration: {
        allowReplacements: false,
      },
      hint: parsedConditions.hint,
      level: level,
    };
    advancement.updateSource(update as any);

    // console.warn("conditions", {
    //   pool,
    //   chosen,
    //   count,
    //   grants: parsedConditions.grants.map((grant) => grant),
    // });

    AdvancementHelper.advancementUpdate(advancement, {
      pool,
      chosen,
      count,
      grants: parsedConditions.grants.map((grant) => grant),
    });

    return advancement;
  }

  // Feats with multichoices
  // You gain proficiency in any combination of three skills or tools of your choice.

  static convertToSingularDie(advancement: I5eAdvancement): I5eAdvancement {
    if (!("configuration" in advancement) || !advancement.configuration) return advancement;
    const configuration = advancement.configuration;
    if (!("scale" in configuration) || !configuration.scale) return advancement;
    const scale = configuration.scale as Record<string, I5eAdvScaleValueDiceEntry>;
    advancement.name += ` (Die)`;
    for (const key of Object.keys(scale)) {
      scale[key].number = 1;
    }
    return advancement;
  }

  static renameTotal(advancement: I5eAdvancement) {
    advancement.name += ` (Total)`;
    return advancement;
  }

  static rename(advancement: I5eAdvancement, { newName = null, identifier = null }: IDDBFixFunctionArgs = {}) {
    if (newName) advancement.name = newName;
    // all advancement configurations upcast safely to I5eAdvConfig for the identifier write
    const configuration = "configuration" in advancement ? advancement.configuration as I5eAdvConfig | undefined : undefined;
    if (identifier && configuration && "identifier" in configuration) configuration.identifier = identifier;
    return advancement;
  }

  /**
   * A dice scale whose die count is a pool size (Warrior of the Gods' 4d12): a number scale holding
   * the count, for the content that reads it as a plain value.
   */
  static diceCountToNumber(advancement: I5eAdvancement): I5eAdvancement {
    if (advancement.type !== "ScaleValue") return advancement;
    const configuration = (advancement as I5eAdvancementScaleValue).configuration;
    if (!configuration || configuration.type !== "dice" || !configuration.scale) return advancement;
    const scale: Record<string, I5eAdvScaleValueNumericEntry> = {};
    for (const [level, entry] of Object.entries(configuration.scale as Record<string, I5eAdvScaleValueDiceEntry>)) {
      if (entry.number === null || entry.number === undefined) continue;
      scale[level] = { value: entry.number };
    }
    configuration.type = "number";
    configuration.scale = scale;
    return advancement;
  }

  static addAdditionalUses(advancement: I5eAdvancementScaleValue) {
    const adv = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ScaleValueAdvancement);
    const configuration = advancement.configuration;
    if (!configuration?.scale) {
      logger.warn("addAdditionalUses: advancement is missing its scale configuration", { advancement });
    }
    const update = {
      configuration: {
        identifier: `${configuration?.identifier}-uses`,
        // the die count is how many dice the pool holds, a use count
        type: "usage",
        scale: {} as Record<string, I5eAdvScaleValueNumericEntry>,
      },
      name: `${advancement.name} (Uses)`,
    };

    for (const [key, value] of Object.entries(configuration?.scale ?? {})) {
      update.configuration.scale[key] = {
        value: (value as I5eAdvScaleValueDiceEntry).number,
      };
    }
    adv.updateSource(update as any);

    return adv.toObject() as unknown as I5eAdvancement;
  }

  /** See AdvancementBuilder.toUsageScale. */
  static toUsageScale(advancement: I5eAdvancement, period: TLimitedUsePeriod | "" = ""): I5eAdvancement {
    return AdvancementBuilder.toUsageScale(advancement, period);
  }

  /** See AdvancementBuilder.buildNumberScale. */
  static buildNumberScale(options: Parameters<typeof AdvancementBuilder.buildNumberScale>[0]): I5eAdvancement {
    return AdvancementBuilder.buildNumberScale(options);
  }

  /** See AdvancementBuilder.buildDiceScale. */
  static buildDiceScale(options: Parameters<typeof AdvancementBuilder.buildDiceScale>[0]): I5eAdvancement {
    return AdvancementBuilder.buildDiceScale(options);
  }

  /**
   * buildNumberScale as an additional-advancement function for the SPECIAL_ADVANCEMENTS tables,
   * where the generated source advancement is ignored.
   */
  static fixedNumberScale(options: Parameters<typeof AdvancementHelper.buildNumberScale>[0]): TDDBScaleValueFixFunction {
    return (_advancement: I5eAdvancementScaleValue): I5eAdvancement => AdvancementHelper.buildNumberScale(options);
  }

  /**
   * Adds level entries missing from a generated scale, for DDB levelScales that only record the
   * value at the level it changes (a scale with no entry at or below the current level resolves
   * to nothing in dnd5e). Existing entries win.
   */
  static addScaleEntries(advancement: I5eAdvancement, { scale = undefined }: IDDBFixFunctionArgs = {}): I5eAdvancement {
    if (!scale) return advancement;
    if (!("configuration" in advancement) || !advancement.configuration) return advancement;
    const configuration = advancement.configuration as I5eAdvScaleValueConfig;
    configuration.scale ??= {};
    for (const [level, entry] of Object.entries(scale)) {
      configuration.scale[level] ??= foundry.utils.deepClone(entry);
    }
    return advancement;
  }

  static addSingularDie(advancement: I5eAdvancement): I5eAdvancement {
    const scaleValue: I5eAdvancement = AdvancementHelper.convertToSingularDie(foundry.utils.duplicate(advancement) as I5eAdvancement);

    scaleValue._id = foundry.utils.randomID();
    foundry.utils.setProperty(scaleValue, `configuration.identifier`, `${foundry.utils.getProperty(advancement, "configuration.identifier")}-die`);

    return scaleValue;
  }

  static generateScaleValueAdvancement(feature: TAdvancementFeatureDefinitions) {
    if (!("levelScales" in feature) || !feature.levelScales || feature.levelScales.length === 0) return null;
    const levelScales = feature.levelScales;
    // distance, number, dice, anything
    let type = "string";
    const die = levelScales[0]?.dice
      ? levelScales[0]?.dice
      : levelScales[0]?.die
        ? levelScales[0]?.die
        : undefined;

    if (die?.diceString && (!die.fixedValue || String(die.fixedValue) === "")) {
      type = "dice";
    } else if (levelScales[0].fixedValue
      && String(levelScales[0].fixedValue) !== ""
      && Number.isInteger(levelScales[0].fixedValue)
    ) {
      type = "number";
    }

    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ScaleValueAdvancement);

    const name = utils.nameString(feature.name);

    const update = {
      configuration: {
        identifier: utils.referenceNameString(name).toLowerCase(),
        type,
        scale: {} as Record<string, I5eAdvScaleValueEntry>,
      },
      value: {},
      name: name,
    } satisfies I5eAdvancementScaleValue;

    levelScales.forEach((scale) => {
      const level = Math.max(scale.level, feature.requiredLevel ?? 1);
      const die = scale.dice ? scale.dice : scale.die ? scale.die : undefined;
      if (type === "dice") {
        update.configuration.scale[level] = {
          number: die?.diceCount,
          faces: die?.diceValue,
        };
      } else if (type === "number") {
        update.configuration.scale[level] = {
          value: scale.fixedValue ?? undefined,
        };
      } else {
        let value = (die?.diceString && die.diceString !== "")
          ? die.diceString
          : "";
        if (die?.fixedValue && String(die.fixedValue) !== "") {
          value += ` + ${die.fixedValue}`;
        }
        if (value === "") {
          value = scale.description;
        }
        update.configuration.scale[level] = {
          value,
        };
      }
    });

    advancement.updateSource(update as any);

    return advancement.toObject() as unknown as I5eAdvancementScaleValue;
  }

  static parseHTMLSaves(description: string) {
    const results = [];

    const textDescription = AdvancementHelper.stripDescription(description);

    // get class saves
    const savingText = (textDescription.toLowerCase().split("saving throws:").pop() ?? "").split("\n")[0].split("The")[0].split(".")[0].split("skills:")[0].trim();
    const saveRegex = /(.*)(?:$|The|\.$|\w+:)/im;
    const saveMatch = savingText.match(saveRegex);

    if (saveMatch) {
      const saveNames = saveMatch[1].replace(" and ", ",").split(",").map((ab) => ab.trim());
      const saves = saveNames
        .filter((name) => DICTIONARY.actor.abilities.some((ab) => ab.long.toLowerCase() === name.toLowerCase()))
        .map((name) => {
          // guaranteed by the identical some() in the filter above
          const dictAbility = DICTIONARY.actor.abilities.find((ab) => ab.long.toLowerCase() === name.toLowerCase())!;
          return dictAbility.value;
        });
      results.push(...saves);
    }
    return results;
  }

  /**
   * Parses an HTML table and retrieves the td value for a given th key
   * @param {string} html The HTML string containing the table
   * @param {string} key The th value to look up
   * @returns {string|null} The corresponding td value, or null if not found
   */
  static getTableValue(html: string, key: string) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const rows = doc.querySelectorAll("tr");

    for (const row of rows) {
      const th = row.querySelector("th");
      const td = row.querySelector("td");

      if (th && td && th.textContent.trim() === key) {
        return td.textContent.trim();
      }
    }

    return null;
  }

  static parseHTMLSkills(description: string) {
    const parsedSkills: IBasicAdvancementParseResponse = {
      choices: [],
      grants: [],
      number: 0,
      allowReplacements: true,
    };

    const tableAdvancements = AdvancementHelper.getTableValue(description, "Skill Proficiencies");
    if (tableAdvancements) {
      const anyChoiceRegex = /choose any (\d+) /i;
      const anyChoiceMatch = tableAdvancements.match(anyChoiceRegex);
      if (anyChoiceMatch) {
        parsedSkills.choices = ["*"];
        parsedSkills.number = parseInt(anyChoiceMatch[1]);
        return parsedSkills;
      }

      const chooseRegex = /Choose (\d+)(?:[ :])/i;
      const chooseMatch = tableAdvancements.match(chooseRegex);
      if (chooseMatch) {
        parsedSkills.number = parseInt(chooseMatch[1]);
      }

      const skillNames = (tableAdvancements.split(":").pop() ?? "")
        .replaceAll(" and ", ",")
        .replaceAll(" or ", ",")
        .split(",")
        .map((name) => name.trim());

      const skills = skillNames
        .filter((name) => DICTIONARY.actor.skills.some((skill) => skill.label.toLowerCase() === name.toLowerCase()))
        .map((name) => {
          // guaranteed by the identical some() in the filter above
          const dictSkill = DICTIONARY.actor.skills.find((skill) => skill.label.toLowerCase() === name.toLowerCase())!;
          return dictSkill.name;
        });
      parsedSkills.choices = skills;

      return parsedSkills;
    }

    // "You also gain proficiency in ..." follows another benefit (Hunt Domain, Genie's Splendor)
    // and reads the same as "You gain proficiency in ..." for every pattern below
    const textDescription = AdvancementHelper.stripDescription(description).replace(/\s/g, " ")
      .replace(/\b(you) also (gain proficiency)/gi, "$1 $2");

    // Choose any three e.g. bard
    const anySkillRegex = /Skills:\sChoose any (\w+)(.*)($|\.$|\w+:)/im;
    const anyMatch = textDescription.match(anySkillRegex);

    if (anyMatch) {
      // const skills = DICTIONARY.actor.skills.map((skill) => skill.name);
      const numberSkills = DICTIONARY.numbers.find((num) => anyMatch[1].toLowerCase() === num.natural);
      parsedSkills.number = numberSkills ? numberSkills.num : 2;
      parsedSkills.choices = ["*"];
      return parsedSkills;
    }

    // Skill Proficiencies: Nature, Survival
    const backgroundSkillRegex = /Skill Proficiencies:\s*(.*?)($|\.$|\w+:)/im;
    const backgroundMatch = textDescription.match(backgroundSkillRegex);

    if (backgroundMatch) {
      const skills = backgroundMatch[1].replace(" and ", ",").split(",").map((skill) => skill.trim());
      skills.forEach((grant) => {
        const dictSkill = DICTIONARY.actor.skills
          .find((skill) =>
            skill.label.toLowerCase() === grant.toLowerCase().split(" ")[0]
            || grant.toLowerCase().includes(skill.label.toLowerCase()),
          );
        if (dictSkill) parsedSkills.grants.push(dictSkill.name);
      });
      return parsedSkills;
    }

    // most other class profs
    // Skills: Choose two from Arcana, Animal Handling, Insight, Medicine, Nature, Perception, Religion, and Survival
    const skillText = (textDescription.toLowerCase().split("skills:").pop() ?? "").split("\n")[0].split("the")[0].split(".")[0].trim();
    const skillRegex = /choose (\w+)(?:\sskills)* from (.*)($|The|\.|\w+:)/im;
    const skillMatch = skillText.match(skillRegex);

    // common feature choice
    // you gain proficiency in one of the following skills of your choice: Deception, Performance, or Persuasion.
    // you gain proficiency with two of the following skills of your choice: Deception, Insight, Intimidation
    // you gain proficiency in one of these skills of your choice: Deception, Performance, or Persuasion.
    const oneOffRegex = /you gain proficiency (?:in|with) (\w+) of (?:the following|these) skills of your choice:\s(.*?)(\.|$)/im;
    const oneOffMatch = textDescription.match(oneOffRegex);

    // You also become proficient in your choice of two of the following skills: Arcana, History, Nature, or Religion.
    const twoRegex = /also become proficient in your choice of (\w+) of the following skills:\s(.*?)(\.|$)/im;
    const twoMatch = textDescription.match(twoRegex);

    // You gain proficiency in two skills of your choice from the following list: Deception, History, Insight, ... or Stealth.
    const listRegex = /you gain proficiency (?:in|with) (\w+) skills? of your choice from the following list:\s(.*?)(\.|$)/im;
    const listMatch = textDescription.match(listRegex);

    const anySkillChoiceMatch = skillMatch ?? oneOffMatch ?? twoMatch ?? listMatch;
    if (anySkillChoiceMatch) {
      const skillNames = anySkillChoiceMatch[2].replace(" and ", ",").replace(" or ", " ").split(",").map((skill) => skill.trim());
      const skills = skillNames
        .filter((name) => DICTIONARY.actor.skills.some((skill) => skill.label.toLowerCase() === name.toLowerCase()))
        .map((name) => {
          // guaranteed by the identical some() in the filter above
          const dictSkill = DICTIONARY.actor.skills.find((skill) => skill.label.toLowerCase() === name.toLowerCase())!;
          return dictSkill.name;
        });
      const numberSkills = DICTIONARY.numbers.find((num) => anySkillChoiceMatch[1].toLowerCase() === num.natural);
      parsedSkills.number = numberSkills ? numberSkills.num : 2;
      parsedSkills.choices = skills;
      return parsedSkills;
    }

    // no more matches, return.
    if (!textDescription.includes("proficiency")) return parsedSkills;

    // You gain proficiency in one skill of your choice.
    // You gain proficiency in an additional skill or learn a new language of your choice.
    // You gain proficiency in one skill or with one tool of your choice. (one pick from either pool)
    if ((/You gain proficiency in one skill or (?:with )?one tool of your choice/i).test(textDescription)) {
      parsedSkills.number = 1;
      parsedSkills.choices = ["*", "tool:*"];
      return parsedSkills;
    }

    // You gain one skill proficiency of your choice, one tool proficiency of your choice, and fluency in one language of your choice.
    // You gain one skill proficiency and one tool proficiency of your choice.
    const additionalMatchRegex = /You gain (?:one skill proficiency (?:and one tool proficiency )?of your choice|proficiency in (?:an additional skill|one skill of your choice))/im;
    const additionalMatch = textDescription.match(additionalMatchRegex);

    if (additionalMatch) {
      parsedSkills.number = 1;
      parsedSkills.choices = ["*"];
      return parsedSkills;
    }

    // You gain proficiency with three skills of your choice. (College of Lore)
    // Not "... of your choice: Deception, Insight" or "... of your choice from", which name a pool.
    const countedAnyMatch = textDescription.match(/You gain proficiency (?:in|with) (\w+) skills? of your choice\b(?!\s*(?::|from\b))/i);
    const countedAny = countedAnyMatch
      ? DICTIONARY.numbers.find((num) => countedAnyMatch[1].toLowerCase() === num.natural)
      : undefined;
    if (countedAny) {
      parsedSkills.number = countedAny.num;
      parsedSkills.choices = ["*"];
      return parsedSkills;
    }

    // You have proficiency in the Insight, Perception, or Survival skill.
    // you gain proficiency in the Persuasion or Deception skill
    // Every listed name must be a skill: "the Arcana skill or one skill of your choice" is not a list.
    const orSkillMatch = textDescription.match(/You (?:have|gain) proficiency in the ([^.]*?\bor\b[^.]*?) skill\b/i);
    if (orSkillMatch) {
      const names = orSkillMatch[1].split(/,\s*(?:or\s+)?|\s+or\s+/).map((name) => name.trim()).filter(Boolean);
      const skills = names
        .map((name) => DICTIONARY.actor.skills.find((skill) => skill.label.toLowerCase() === name.toLowerCase())?.name)
        .filter((name): name is T5eSkillKey => !!name);
      if (skills.length > 1 && skills.length === names.length) {
        parsedSkills.number = 1;
        parsedSkills.choices = skills;
        return parsedSkills;
      }
    }

    // You gain proficiency in the Intimidation skill.
    // You gain proficiency in the Insight and Medicine skills, and you
    // you gain proficiency in the Performance skill if you don’t already have it.
    const explicitSkillGrantRegex = /You gain proficiency in the (.*) skill( if you don’t already have it)?/i;
    const explicitSkillGrantMatch = textDescription.match(explicitSkillGrantRegex);

    if (explicitSkillGrantMatch) {
      const skills = explicitSkillGrantMatch[1].replace(" and ", ",").split(",").map((skill) => skill.trim());
      skills.forEach((grant) => {
        const dictSkill = DICTIONARY.actor.skills
          .find((skill) => skill.label.toLowerCase() === grant.toLowerCase());
        if (dictSkill) parsedSkills.grants.push(dictSkill.name);
      });
      return parsedSkills;
    }

    // not matches, so return empty parsed set
    return parsedSkills;
  }

  /**
   * The trait advancement key of a language named in rules text ("standard:common"), or null when
   * neither the name nor DDB's "(WoW)" copy of it is a known language.
   */
  static languageAdvancementKey(name: string): string | null {
    const trimmed = name.trim().toLowerCase();
    const language = DICTIONARY.actor.languages.find((lang) => lang.name.toLowerCase() === trimmed)
      ?? DICTIONARY.actor.languages.find((lang) => lang.name.toLowerCase() === `${trimmed} (wow)`);
    if (!language) return null;
    return SystemHelpers.languageTraitKey(language);
  }

  /**
   * The languages listed in a description's language tables (a "Language" column, as in the World of
   * Warcraft Alliance and Horde Languages tables), as trait advancement keys. With a table name only
   * the table whose caption carries it is read. Languages that map to nothing are left out; when no
   * table yields a language the pool is any language.
   */
  static languageTablePool(description: string, tableName?: string): string[] {
    if (tableName?.trim().toLowerCase() === "standard") return ["standard:*"];
    const pool = new Set<string>();
    for (const table of description.match(/<table[\s\S]*?<\/table>/gi) ?? []) {
      const caption = htmlToText((/<caption[^>]*>([\s\S]*?)<\/caption>/i).exec(table)?.[1] ?? "").trim();
      if (tableName && !caption.toLowerCase().includes(tableName.trim().toLowerCase())) continue;
      const headers = (table.match(/<th[^>]*>[\s\S]*?<\/th>/gi) ?? []).map((cell) => htmlToText(cell).trim().toLowerCase());
      const column = headers.indexOf("language");
      if (column === -1) continue;
      for (const row of table.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) ?? []) {
        const cells = (row.match(/<td[^>]*>[\s\S]*?<\/td>/gi) ?? []).map((cell) => htmlToText(cell).trim());
        const key = cells[column] ? AdvancementHelper.languageAdvancementKey(cells[column]) : null;
        if (key) pool.add(key);
      }
    }
    return pool.size > 0 ? Array.from(pool) : ["*"];
  }

  static parseHTMLLanguages(description: string) {
    const parsedLanguages: IBasicAdvancementParseResponse = {
      grants: [],
      choices: [],
      number: 0,
    };
    const textDescription = AdvancementHelper.stripDescription(description);

    // Background languages
    const languagesRegex = /Languages:\s(.*?)($|\.$|\w+:)/im;
    const languagesMatch = textDescription.match(languagesRegex);

    // Your character knows at least three languages: Common plus two languages you roll or choose from the Standard Languages table
    const standardLanguagesRegex = /Your character knows at least three languages:\sCommon plus two languages you roll or choose from the Standard Languages table/im;
    const standardLanguagesMatch = textDescription.match(standardLanguagesRegex);
    if (standardLanguagesMatch) {
      parsedLanguages.grants = ["standard:common"];
      parsedLanguages.number = 2;
      parsedLanguages.choices = ["standard:*"];
      return parsedLanguages;
    }

    // Your character knows Common plus two languages you roll or choose from the Alliance Languages table.
    const plusTableRegex = /knows ([\w' ]+?) plus (\w+) languages you roll or choose from the ([\w' ]+?) Languages table/i;
    const plusTableMatch = textDescription.match(plusTableRegex);
    if (plusTableMatch) {
      const grant = AdvancementHelper.languageAdvancementKey(plusTableMatch[1]);
      if (grant) parsedLanguages.grants = [grant];
      parsedLanguages.number = DICTIONARY.numbers.find((num) => num.natural === plusTableMatch[2].toLowerCase())?.num ?? 2;
      // the table lists the granted language too; it is not one of the two picked
      parsedLanguages.choices = AdvancementHelper.languageTablePool(description, plusTableMatch[3])
        .filter((key) => !parsedLanguages.grants.includes(key));
      return parsedLanguages;
    }

    // Your character knows either Common (if they belong to the Alliance) or Orcish (if they belong to the
    // Horde), plus two languages you roll or choose from the appropriate table: the faction language is a
    // pick of one, and the two others come from every language table the description carries
    const eitherTableRegex = /knows either ([\w' ]+?) \([^)]*\) or ([\w' ]+?) \([^)]*\),? plus (\w+) languages you roll or choose/i;
    const eitherTableMatch = textDescription.match(eitherTableRegex);
    if (eitherTableMatch) {
      const factionPool = [eitherTableMatch[1], eitherTableMatch[2]]
        .map((name) => AdvancementHelper.languageAdvancementKey(name))
        .filter((key): key is string => key !== null);
      parsedLanguages.number = DICTIONARY.numbers.find((num) => num.natural === eitherTableMatch[3].toLowerCase())?.num ?? 2;
      parsedLanguages.choices = AdvancementHelper.languageTablePool(description);
      if (factionPool.length > 0) parsedLanguages.extraChoices = [{ count: 1, pool: factionPool }];
      return parsedLanguages;
    }

    // Languages: Giant and one other language of your choice
    // Languages: Any one of your choice
    // Languages: one of your choice
    // Languages: One of your choice of Elvish, Gnomish, Goblin, or Sylvan
    // Languages: Two of your choice
    if (languagesMatch) {
      const choiceRegexComplex = /(?:(\w+)?(?: and))?\s?(?:(\w+)(?: other language)*)\sof\syour\schoice(?: of (.*))*/im;
      const complexMatch = languagesMatch[1].match(choiceRegexComplex);
      if (complexMatch) {
        if (complexMatch[1]) {
          const dictMatch = DICTIONARY.actor.languages.find((l) =>
            l.name.toLowerCase() === complexMatch[1].split(" ")[0].toLowerCase().trim()
            || complexMatch[1].toLowerCase().includes(l.name.toLowerCase()),
          );
          if (dictMatch) {
            const language = SystemHelpers.languageTraitKey(dictMatch);
            parsedLanguages.grants.push(language);
          }
        }
        if (complexMatch[2]) {
          const number = DICTIONARY.numbers.find((num) => complexMatch[2].toLowerCase().trim() === num.natural);
          parsedLanguages.number = number ? number.num : 1;
          if (complexMatch[3]) {
            const languages = complexMatch[3].replace(" or ", ",").split(",").map((skill) => skill.trim());
            languages.forEach((choice) => {
              const dictMatch = DICTIONARY.actor.languages.find((l) =>
                l.name.toLowerCase() === choice.toLowerCase().split(" ")[0]
                || choice.toLowerCase().includes(l.name.toLowerCase()),
              );
              if (dictMatch) {
                const language = SystemHelpers.languageTraitKey(dictMatch);
                parsedLanguages.choices.push(language);
              }
            });
          } else {
            parsedLanguages.choices = ["*"];
          }
        }
        return parsedLanguages;
      }

      // Languages: Choose one of Draconic, Goblin, or Vedalken
      const choiceOfRegex = /choose (\w+)(?: of (.*))*/im;
      const simpleChoice = textDescription.match(choiceOfRegex);
      if (simpleChoice) {
        const number = DICTIONARY.numbers.find((num) => simpleChoice[1].toLowerCase().trim() === num.natural);
        parsedLanguages.number = number ? number.num : 1;
        if (simpleChoice[2]) {
          const languages = simpleChoice[2].replace(" or ", ",").split(",").map((skill) => skill.trim());
          languages.forEach((choice) => {
            const dictMatch = DICTIONARY.actor.languages.find((l) =>
              l.name.toLowerCase() === choice.toLowerCase().split(" ")[0]
              || choice.toLowerCase().includes(l.name.toLowerCase()),
            );
            // console.warn("lang check", {
            //   simple: simpleChoice[2],
            //   choice,
            //   languages,
            //   matchVal: choice.toLowerCase().split(" ")[0],
            //   dictMatch,
            // });
            if (dictMatch) {
              const language = SystemHelpers.languageTraitKey(dictMatch);
              parsedLanguages.choices.push(language);
            }
          });
        } else {
          parsedLanguages.choices = ["*"];
        }

        return parsedLanguages;
      }

      // Languages: Draconic or Elven
      parsedLanguages.number = 1;
      if (languagesMatch[1]) {
        const languages = languagesMatch[1].replace(" or ", ",").split(",").map((skill) => skill.trim());
        languages.forEach((choice) => {
          const dictMatch = DICTIONARY.actor.languages.find((l) => l.name.toLowerCase() === choice.toLowerCase());
          if (dictMatch) {
            const language = SystemHelpers.languageTraitKey(dictMatch);
            parsedLanguages.choices.push(language);
          }
        });
        return parsedLanguages;
      }
    }

    // you learn one language of your choice.
    // You also learn two languages of your choice.
    // You gain proficiency in an additional skill or learn a new language of your choice.
    // learn one language of your choice that is spoken by your
    const ofYourChoiceRegex = /learn (\w+?|a new) language(?:s)? of your choice/im;
    const ofYourChoiceMatch = textDescription.match(ofYourChoiceRegex);

    if (ofYourChoiceMatch) {
      const number = DICTIONARY.numbers.find((num) => ofYourChoiceMatch[1].toLowerCase() === num.natural);
      parsedLanguages.number = number ? number.num : 2;
      parsedLanguages.choices = ["*"];
      return parsedLanguages;
    }

    // You can speak, read, and write Common and Dwarvish.
    // You can speak, read, and write Common and Elvish.
    // You can speak, read, and write Common and one extra language of your choice
    // Your character can speak, read, and write Common and one other language that
    // You learn to speak, read, and write Sylvan.
    // You gain proficiency with smith’s tools, and you learn to speak, read, and write Giant.
    const speakReadAndWriteRegex = /speak, read, and write (.*?)(?:\.|$)/im;
    const speakReadAndWriteMatch = textDescription.match(speakReadAndWriteRegex);

    if (speakReadAndWriteMatch) {
      const languages = speakReadAndWriteMatch[1].replace(" and ", ",").split(",").map((skill) => skill.trim());
      parsedLanguages.number = 0;
      languages.forEach((grant) => {
        if (grant.includes("other language") || grant.includes("of your choice")) {
          parsedLanguages.number++;
          parsedLanguages.choices = ["*"];
        } else {
          const dictMatch = DICTIONARY.actor.languages.find((l) => l.name.toLowerCase() === grant.toLowerCase());
          if (dictMatch) {
            const language = SystemHelpers.languageTraitKey(dictMatch);
            parsedLanguages.grants.push(language);
          }
        }

      });
      return parsedLanguages;
    }

    // You gain one skill proficiency of your choice, one tool proficiency of your choice, and fluency in one language of your choice.
    const featMatchRegex = /fluency in (\w+) language(?:s)? of your choice/i;
    const featMatch = textDescription.match(featMatchRegex);

    if (featMatch) {
      const number = DICTIONARY.numbers.find((num) => featMatch[1].toLowerCase() === num.natural);
      parsedLanguages.number = number ? number.num : 1;
      parsedLanguages.number = 1;
      parsedLanguages.choices = ["*"];
      return parsedLanguages;
    }

    return parsedLanguages;
  }

  static TOOL_GROUPS = {
    "musical instrument": "music",
    "gaming set": "game",
    "artisan's tools": "art",
    "vehicle": "vehicle",
  };

  static getToolGroup(text: string) {
    for (const [key, value] of Object.entries(AdvancementHelper.TOOL_GROUPS)) {
      if (utils.nameString(text).toLowerCase().includes(key)) return value;
    }
    return null;
  }

  static getDictionaryTool(name: string) {
    const directMatch = DICTIONARY.actor.proficiencies.find((tool) =>
      tool.type === "Tool"
      && tool.name.toLowerCase() === utils.nameString(name).toLowerCase(),
    );
    if (directMatch) return directMatch;

    const dictionaryTools = DICTIONARY.actor.proficiencies.filter((tool) => tool.type === "Tool");
    for (const tool of dictionaryTools) {
      if (utils.nameString(name).toLowerCase().includes(tool.name.toLowerCase())) return tool;
    }
    return null;
  }

  static getToolAdvancementValue(text: string) {
    const match = AdvancementHelper.getDictionaryTool(text);
    if (match) {
      // tools dnd5e has no id for are keyed off their name, the same as they are on the actor
      const key = DDBToolProficiencies.getToolKey(match);
      const stub = match.toolType === ""
        ? key
        : `${match.toolType}:${key}`;
      return stub;
    }
    return null;
  }


  static parseHTMLTools(description: string) {
    const parsedTools: IBasicAdvancementParseResponse = {
      choices: [],
      grants: [],
      number: 0,
    };

    const tableAdvancements = AdvancementHelper.getTableValue(description, "Tool Proficiencies");
    if (tableAdvancements) {
      const anyChoiceRegex = /choose any (\d+) /i;
      const anyChoiceMatch = tableAdvancements.match(anyChoiceRegex);
      if (anyChoiceMatch) {
        parsedTools.choices = ["*"];
        parsedTools.number = parseInt(anyChoiceMatch[1]);
        return parsedTools;
      }

      const proficiencies = new Set<string>();

      const toolNames = (tableAdvancements
        .split("(")[0]
        .split(":").pop() ?? "")
        .replaceAll(" and ", ",")
        .replaceAll(" or ", ",")
        .split(",")
        .map((name) => name.trim());

      let isChoice = false;

      const toolTypeOfRegex = /choose (\w+|\d+) type of (.*)($|\.:)/i;
      const toolChoiceRegex = /choose (\d+|\w+) (.*)($|\.:)/i;
      const finalChoiceRegex = /(\d+|\w+) (.*) of your choice($|\.:)/i;
      for (const toolString of toolNames) {
        const toolChoiceMatch = toolString.match(toolTypeOfRegex)
          ?? toolString.match(toolChoiceRegex)
          ?? toolString.match(finalChoiceRegex);
        if (toolChoiceMatch) {
          isChoice = true;
          const numberTools = DICTIONARY.numbers.find((num) => toolChoiceMatch[1].toLowerCase() === num.natural)?.num
            ?? parseInt(toolChoiceMatch[1]);
          parsedTools.number = Number.isInteger(numberTools) ? numberTools : 1;
          toolChoiceMatch[2].split(" or ").forEach((toolGroupMatch) => {
            const toolGroup = AdvancementHelper.getToolGroup(toolGroupMatch.trim());
            if (toolGroup) {
              proficiencies.add(`${toolGroup}:*`);
            }
          });
        } else {
          const stub = AdvancementHelper.getToolAdvancementValue(toolString);
          if (stub) {
            proficiencies.add(stub);
          } else {
            const toolGroup = AdvancementHelper.getToolGroup(toolString.trim());

            if (toolGroup) {
              proficiencies.add(`${toolGroup}:*`);
            }
          }
        }
      }

      const chooseRegex = /Choose (\d+)(?:[ :])/i;
      const chooseMatch = tableAdvancements.match(chooseRegex);
      if (isChoice || chooseMatch) {
        if (chooseMatch) parsedTools.number = parseInt(chooseMatch[1]);
        parsedTools.choices = Array.from(proficiencies);
      } else {
        parsedTools.grants = Array.from(proficiencies);
      }

      return parsedTools;
    }

    const textDescription = AdvancementHelper.stripDescription(description);

    // Tools: None
    if (textDescription.includes("Tools: None")) return parsedTools;

    // Tools: Choose one type of artisan’s tools or one musical instrument
    const anyToolsRegex = /^Tools:\sChoose (\w+) type of (.*)($|\.|\w+:)/im;
    const anyMatch = textDescription.match(anyToolsRegex);
    // Tools: Three musical instruments of your choice
    const anyToolsRegex2 = /^Tools:\s(\w+)\s(.*) of your choice($|\.|\w+:)/im;
    const anyMatch2 = textDescription.match(anyToolsRegex2);

    const anyToolsMatch = anyMatch ?? anyMatch2;
    if (anyToolsMatch) {
      // const skills = DICTIONARY.actor.skills.map((skill) => skill.name);
      const countWord = anyToolsMatch[1].toLowerCase();
      const numberTools = DICTIONARY.numbers.find((num) => countWord === num.natural);
      // "Tools: A tool of your choice" reads its count as "a"
      parsedTools.number = numberTools ? numberTools.num : ["a", "an"].includes(countWord) ? 1 : 2;
      const toolArray = anyToolsMatch[2].split(" or ");
      for (const toolString of toolArray) {
        const toolGroup = AdvancementHelper.getToolGroup(toolString);
        if (toolGroup) {
          parsedTools.choices.push(`${toolGroup}:*`);
        } else if ((/^(?:\w+\s)?tools?$/i).test(toolString.trim())) {
          // any tool ("a tool of your choice"), the trait pool's tool:*
          parsedTools.choices.push("*");
        } else {
          logger.error(`Could not find tool group for ${toolString}, please log an issue`);
        }
      }
      return parsedTools;
    }

    // Tools: Thieves' tools, tinker's tools, one type of artisan's tools of your choice
    // Tools: Herbalism kit
    // Tool Proficiencies: Disguise Kit, one type of Gaming Set or Musical Instrument
    const toolGrantsRegex = /^(?:Tools|Tool Proficiencies):\s(.*?)($|\.|\w+:)/im;
    const toolGrantsMatch = textDescription.match(toolGrantsRegex);

    const toolChoiceRegex = /(\w+) type of (.*)($|\.|\w+:)/i;
    if (toolGrantsMatch) {
      const grantsArray = toolGrantsMatch[1].split(",").map((grant) => grant.trim());
      for (const toolString of grantsArray) {
        const toolChoiceMatch = toolString.match(toolChoiceRegex);
        if (toolChoiceMatch) {
          const numberTools = DICTIONARY.numbers.find((num) => toolChoiceMatch[1].toLowerCase() === num.natural);
          parsedTools.number = numberTools ? numberTools.num : 1;
          toolChoiceMatch[2].split(" or ").forEach((toolGroupMatch) => {
            const toolGroup = AdvancementHelper.getToolGroup(toolGroupMatch.trim());
            if (toolGroup) {
              parsedTools.choices.push(`${toolGroup}:*`);
            }
          });
        } else {
          const stub = AdvancementHelper.getToolAdvancementValue(toolString);
          if (stub) {
            parsedTools.grants.push(stub);
          }
        }
      }
      return parsedTools;
    }

    // no more matches, return.
    if (!textDescription.includes("proficiency")) return parsedTools;


    // You gain proficiency with alchemist’s supplies. If you already have this proficiency, you gain proficiency with one other type of artisan’s tools of your choice.
    // You also gain proficiency with smith’s tools.
    // You gain proficiency with woodcarver’s tools.
    // you gain proficiency with heavy armor and smith’s tools
    // you gain proficiency with one type of artisan’s tools of your choice.
    // You gain proficiency with smith’s tools, and you learn to speak, read, and write Giant.
    // and you gain proficiency with the herbalism kit.
    // You also gain proficiency with brewer’s supplies if you don’t already have it.
    // you gain proficiency with the disguise kit and the poisoner’s kit.
    // you gain proficiency with the disguise kit, the forgery kit, and one gaming set of your choice.
    // you gain proficiency with Tinker’s Tools
    // You gain proficiency with Alchemist’s Supplies and the Herbalism Kit.

    const additionalMatchRegex = /You gain proficiency with (.*?)(?:$|\.|\w+:)/im;
    const additionalMatch = textDescription.match(additionalMatchRegex);

    if (additionalMatch) {
      const additionalMatches = additionalMatch[1]
        .replace(" and the ", ",")
        .replace(" and ", ",")
        .split(",").map((skill) => skill.trim().replace(/^the /i, ""));
      for (const match of additionalMatches) {
        const toolChoiceRegex = /(\w+) (.*?) of your choice($|\.|\w+:)/i;
        const choiceMatch = match.match(toolChoiceRegex);
        if (choiceMatch) {
          const numberTools = DICTIONARY.numbers.find((num) => choiceMatch[1].toLowerCase() === num.natural);
          parsedTools.number = numberTools ? numberTools.num : 1;
          const toolGroup = AdvancementHelper.getToolGroup(choiceMatch[2]);
          if (toolGroup) {
            parsedTools.choices.push(`${toolGroup}:*`);
          }
        } else {
          const stub = AdvancementHelper.getToolAdvancementValue(match);
          if (stub) {
            parsedTools.grants.push(stub);
          }
        }
      }

      return parsedTools;
    }

    // You gain one skill proficiency of your choice, one tool proficiency of your choice, and fluency in one language of your choice.
    const featMatchRegex = /(\w*) tool proficiency of your choice/i;
    const featMatch = textDescription.match(featMatchRegex);

    if (featMatch) {
      parsedTools.number = 1;
      parsedTools.choices = ["*"];
      return parsedTools;
    }

    return parsedTools;
  }

  static ARMOR_GROUPS = DICTIONARY.actor.proficiencies
    .filter((prof) => prof.type === "Armor" && foundry.utils.hasProperty(prof, "foundryValue") && prof.advancement === "")
    .reduce((acc, prof) => {
      // the hasProperty filter above guarantees foundryValue is present
      (acc as Record<string, string>)[prof.name.toLowerCase()] = prof.foundryValue ?? "";
      return acc;
    }, {} as Record<string, string>);

  static getArmorGroup(text: string) {
    for (const [key, value] of Object.entries(AdvancementHelper.ARMOR_GROUPS)) {
      if (utils.nameString(text).toLowerCase().includes(key)) return value;
    }
    return null;
  }

  static getDictionaryArmor(name: string) {
    const directMatch = DICTIONARY.actor.proficiencies.find((prof) =>
      prof.type === "Armor" && foundry.utils.hasProperty(prof, "foundryValue")
      && prof.name.toLowerCase() === utils.nameString(name).toLowerCase(),
    );
    if (directMatch) return directMatch;

    const dictionaryProfs = DICTIONARY.actor.proficiencies.filter((prof) =>
      prof.type === "Armor" && foundry.utils.hasProperty(prof, "foundryValue"),
    );
    for (const prof of dictionaryProfs) {
      if (utils.nameString(name).toLowerCase().includes(prof.name.toLowerCase())) return prof;
    }
    return null;
  }

  static getArmorAdvancementValue(text: string) {
    const match = AdvancementHelper.getDictionaryArmor(text);
    if (match) {
      const stub = match.advancement === ""
        ? match.foundryValue
        : `${match.advancement}:${match.foundryValue}`;
      return stub;
    }
    return null;
  }

  static parseHTMLArmorProficiencies(description: string) {
    const parsedArmorProficiencies: IBasicAdvancementParseResponse = {
      choices: [],
      grants: [],
      number: 0,
    };

    const tableAdvancements = AdvancementHelper.getTableValue(description, "Armor Training");
    if (tableAdvancements) {
      const names = (tableAdvancements.split(":").pop() ?? "")
        .replaceAll(" and ", ",")
        .replaceAll(" or ", ",")
        .split(",")
        .map((name) => name.trim());

      names.forEach((name) => {
        const stub = AdvancementHelper.getArmorAdvancementValue(name);
        if (stub) {
          parsedArmorProficiencies.grants.push(stub);
        }
      });

      return parsedArmorProficiencies;
    }

    const textDescription = AdvancementHelper.stripDescription(description);

    // Armor: None
    if (textDescription.includes("Armor: None")) return parsedArmorProficiencies;

    // Armor: Light armor, medium armor, shields
    // Armor: Light armor, medium armor, shields
    // Armor: All armor, shields
    const grantsRegex = /^Armor:\s(.*?)($|\.|\w+:)/im;
    const grantsMatch = textDescription.match(grantsRegex);

    if (grantsMatch) {
      const grantsArray = grantsMatch[1].split(",").map((grant) => grant.trim());
      for (const grant of grantsArray) {
        const stub = AdvancementHelper.getArmorAdvancementValue(grant);
        if (stub === "all") {
          parsedArmorProficiencies.grants.push("lgt", "med", "hvy");
        } else if (stub) {
          parsedArmorProficiencies.grants.push(stub);
        }
      }
      return parsedArmorProficiencies;
    }

    // no more matches, return.
    if (!textDescription.includes("proficiency")) return parsedArmorProficiencies;

    // You gain proficiency with heavy armor.
    // you gain proficiency with heavy armor and smith’s tools
    // You gain proficiency with light armor, and you gain proficiency with one type of one-handed melee weapon of your choice.

    const additionalMatchRegex = /You gain proficiency with (.*?)($|\.|\w+:)/im;
    const additionalMatch = textDescription.match(additionalMatchRegex);

    if (additionalMatch) {
      const additionalMatches = additionalMatch[1].replace(" and ", ",").split(",").map((m) => m.trim());
      for (const grant of additionalMatches) {
        const stub = AdvancementHelper.getArmorAdvancementValue(grant);
        if (stub) {
          parsedArmorProficiencies.grants.push(stub);
        }
      }
    }

    return parsedArmorProficiencies;
  }

  static WEAPON_GROUPS = DICTIONARY.actor.proficiencies
    .filter((prof) =>
      prof.type === "Weapon"
      && foundry.utils.getProperty(prof, "foundryValue") !== ""
      && prof.advancement === "",
    )
    .reduce((acc, prof) => {
      // the foundryValue !== "" filter above guarantees foundryValue is present
      (acc as Record<string, string>)[prof.name.toLowerCase()] = prof.foundryValue ?? "";
      return acc;
    }, {} as Record<string, string>);

  static getWeaponGroup(text: string) {
    for (const [key, value] of Object.entries(AdvancementHelper.WEAPON_GROUPS)) {
      if (utils.nameString(text).toLowerCase().includes(key)) return value;
    }
    return null;
  }

  static getStrictWeaponGroup(text: string) {
    for (const [key, value] of Object.entries(AdvancementHelper.WEAPON_GROUPS)) {
      if (utils.nameString(text).toLowerCase() === utils.nameString(key).toLowerCase()) return value;
    }
    return null;
  }

  static getDictionaryWeapon(name: string) {
    const match = DICTIONARY.actor.proficiencies.find((prof) =>
      prof.type === "Weapon"
      && foundry.utils.getProperty(prof, "foundryValue") !== ""
      && (prof.name.toLowerCase() === utils.nameString(name).toLowerCase()
        || `${prof.name.toLowerCase()}s` === utils.nameString(name).toLowerCase()
        || `the ${prof.name.toLowerCase()}` === utils.nameString(name).toLowerCase()),
    );
    if (match) return match;
    return null;
  }

  /** Advancement stubs for the individual weapons the predicate accepts ("mar:longbow", "dagger"). */
  static weaponStubs(predicate: (prof: typeof DICTIONARY.actor.proficiencies[number]) => boolean): string[] {
    return DICTIONARY.actor.proficiencies
      .filter((prof) => prof.type === "Weapon" && foundry.utils.getProperty(prof, "foundryValue") !== "" && predicate(prof))
      .map((prof) => (prof.advancement === "" ? prof.foundryValue : `${prof.advancement}:${prof.foundryValue}`))
      .filter((stub): stub is string => stub !== undefined);
  }

  static getWeaponAdvancementValue(text: string) {
    const match = AdvancementHelper.getDictionaryWeapon(text);
    if (match) {
      const stub = match.advancement === ""
        ? match.foundryValue
        : `${match.advancement}:${match.foundryValue}`;
      return stub;
    }
    return null;
  }

  /**
   * Weapon Mastery offers any weapon; the count comes from "the mastery properties of two kinds of
   * ... weapons", so a feature with no picks yet (a munched class) still gets its Trait choice.
   */
  static parseHTMLWeaponMasteryProficiencies(description: string) {
    const countMatch = AdvancementHelper.stripDescription(description ?? "")
      .match(/mastery propert(?:y|ies) of (\w+) kinds? of/i);
    const count = countMatch
      ? DICTIONARY.numbers.find((n) => n.natural === countMatch[1].toLowerCase())?.num ?? 0
      : 0;
    const parsedWeaponsProficiencies: IBasicAdvancementParseResponse = {
      choices: ["*"],
      grants: [] as any[],
      number: count,
    };
    return parsedWeaponsProficiencies;
  }


  static parseHTMLWeaponProficiencies(description: string) {
    const parsedWeaponsProficiencies: IBasicAdvancementParseResponse = {
      choices: [],
      grants: [],
      number: 0,
    };

    const tableAdvancements = AdvancementHelper.getTableValue(description, "Weapon Proficiencies");
    if (tableAdvancements) {
      const nameString = tableAdvancements.split(":").pop() ?? "";
      const names = nameString
        .replaceAll(" and ", ",")
        .replaceAll(" or ", ",")
        .split(",")
        .map((name) => name.trim());

      const proficiencies = new Set<string>();

      for (const name of names) {
        const weaponGroup = AdvancementHelper.getStrictWeaponGroup(name);
        if (weaponGroup) {
          proficiencies.add(`${weaponGroup}`);
        } else if (nameString.toLowerCase().includes("martial weapons that have the")) {
          const propertyRegex = /martial weapons that have the (.*) property/i;
          const propertyMatch = nameString.match(propertyRegex);
          if (!propertyMatch) continue;

          const properties = propertyMatch[1]
            .replace(" and ", ",")
            .replace(" or ", ",")
            .split(",")
            .map((prop) => prop.trim())
            .map((prop) => {
              const dictProp = DICTIONARY.weapon.properties
                .find((p) => p.name.toLowerCase() === prop.toLowerCase());
              return dictProp ? dictProp.value : null;
            })
            .filter((prop) => prop !== null);

          const weapons = DICTIONARY.actor.proficiencies.filter((prof) => {
            const basic = prof.type === "Weapon"
              && prof.subType === "Martial Weapon"
              && foundry.utils.getProperty(prof, "foundryValue") !== "";
            if (!basic) return false;
            for (const prop of properties) {
              if (foundry.utils.getProperty(prof, `properties.${prop}`)) return true;
            }
            return false;
          }).map((prof) => {
            const stub = prof.advancement === ""
              ? prof.foundryValue
              : `${prof.advancement}:${prof.foundryValue}`;
            return stub;
          }).filter((stub) => stub !== undefined);
          for (const weapon of weapons) {
            proficiencies.add(weapon);
          }
        } else if ((/^(melee|ranged) (simple|martial) weapons?$/i).test(name)) {
          // dnd5e has no ranged or melee group, so "Ranged Martial weapons" (Gunslinger) grants each weapon
          const [, reach, kind] = (/^(melee|ranged) (simple|martial) weapons?$/i).exec(name)!;
          const subType = `${utils.capitalize(kind.toLowerCase())} Weapon`;
          const melee = reach.toLowerCase() === "melee";
          for (const stub of AdvancementHelper.weaponStubs((prof) =>
            prof.subType === subType && foundry.utils.getProperty(prof, "melee") === melee)) {
            proficiencies.add(stub);
          }
        } else if (name.toLowerCase() === "improvised weapons") {
          // This proficiency is a dnd5e special flag, emitted by its granting class or feat.
          logger.debug("Improvised weapon proficiency uses the system's special proficiency flag");
        } else {
          logger.warn(`unknown weapon group choices ${name}`);
        }
      }

      const chooseRegex = /Choose (\d+)(?:[ :])/i;
      const chooseMatch = tableAdvancements.match(chooseRegex);

      if (chooseMatch) {
        parsedWeaponsProficiencies.number = parseInt(chooseMatch[1]);
        parsedWeaponsProficiencies.choices = Array.from(proficiencies);
      } else {
        parsedWeaponsProficiencies.grants = Array.from(proficiencies);
      }
      return parsedWeaponsProficiencies;
    }


    const textDescription = AdvancementHelper.stripDescription(description);

    // Weapons: None
    if (textDescription.includes("Weapons: None")) return parsedWeaponsProficiencies;

    // Weapons: Simple weapons, martial weapons
    // Weapons: Simple weapons
    // Weapons: Simple weapons, hand crossbows, longswords, rapiers, shortswords
    const weaponGrantsRegex = /^Weapons:\s(.*?)($|\.|\w+:)/im;
    const weaponGrantsMatch = textDescription.match(weaponGrantsRegex);

    const weaponChoiceRegex = /(\w+) type of (.*)($|\.|\w+:)/i;
    if (weaponGrantsMatch) {
      const grantsArray = weaponGrantsMatch[1].split(",").map((grant) => grant.trim());
      for (const weaponString of grantsArray) {
        const weaponChoiceMatch = weaponString.match(weaponChoiceRegex);
        if (weaponChoiceMatch) {
          const number = DICTIONARY.numbers.find((num) => weaponChoiceMatch[1].toLowerCase() === num.natural);
          parsedWeaponsProficiencies.number = number ? number.num : 1;
          const group = AdvancementHelper.getWeaponGroup(weaponChoiceMatch[2]);
          if (group) {
            parsedWeaponsProficiencies.choices.push(`${group}:*`);
          }
        } else {
          const stub = AdvancementHelper.getWeaponAdvancementValue(weaponString);
          if (stub) {
            parsedWeaponsProficiencies.grants.push(stub);
          }
        }
      }
      return parsedWeaponsProficiencies;
    }

    const bladeSingerRegex = /You gain proficiency with all Melee Martial weapons that don’t have the Two-Handed or Heavy property./i;
    if (bladeSingerRegex.test(textDescription)) {
      const weapons = DICTIONARY.actor.proficiencies.filter((prof) =>
        prof.type === "Weapon"
        && foundry.utils.getProperty(prof, "foundryValue") !== ""
        && foundry.utils.getProperty(prof, "subType") === "Martial Weapon"
        && foundry.utils.getProperty(prof, "melee") === true
        && foundry.utils.getProperty(prof, "properties.two") !== true
        && foundry.utils.getProperty(prof, "properties.hvy") !== true,
      ).map((prof) => {
        const stub = prof.advancement === ""
          ? prof.foundryValue
          : `${prof.advancement}:${prof.foundryValue}`;
        return stub;
      }).filter((stub) => stub !== undefined);
      parsedWeaponsProficiencies.grants.push(...weapons);
      return parsedWeaponsProficiencies;
    }

    // no more matches, return.
    if (!textDescription.includes("proficiency")) return parsedWeaponsProficiencies;

    // you gain proficiency with medium armor and the scimitar.
    // You gain proficiency with martial weapons.
    // At 1st level, you gain proficiency with martial weapons and heavy armor.
    // You gain proficiency with light armor, and you gain proficiency with one type of one-handed melee weapon of your choice.
    // You gain proficiency with four weapons of your choice. Each one must be a simple or a martial weapon.
    const additionalMatchRegex = /You gain proficiency with (.*?)($|\.|\w+:)/im;
    const additionalMatch = textDescription.match(additionalMatchRegex);

    if (additionalMatch) {
      const additionalMatches = additionalMatch[1].replace(" and ", ",").split(",").map((skill) => skill.trim());
      for (const match of additionalMatches) {
        // The same sentence shape grants skills or tools ("three skills of your choice", Lore Bard),
        // and an option list can hold several ("a Gaming Set of your choice", then "a martial weapon
        // of your choice", College of the Road), so take the first clause that names a weapon.
        // A clause stops at a comma, so "Martial weapons, proficiency in one skill of your choice" is a
        // weapon grant beside a skill choice, not a weapon choice.
        const weaponChoiceRegex = /proficiency (?:with|in) (\w+) ([^.,\n]*?) of your choice/gi;
        const choiceMatch = [...textDescription.matchAll(weaponChoiceRegex)].find((choice) => (/weapon/i).test(choice[2]));
        if (choiceMatch) {
          const numberWeapons = DICTIONARY.numbers.find((num) => choiceMatch[1].toLowerCase() === num.natural);
          parsedWeaponsProficiencies.number = numberWeapons ? numberWeapons.num : 1;
          const weaponGroup = AdvancementHelper.getWeaponGroup(choiceMatch[2]);
          if (weaponGroup) {
            parsedWeaponsProficiencies.choices.push(`${weaponGroup}:*`);

          } else if (choiceMatch[2].toLowerCase().includes("one-handed melee weapon")) {
            const weapons = DICTIONARY.actor.proficiencies.filter((prof) =>
              prof.type === "Weapon"
              && foundry.utils.getProperty(prof, "foundryValue") !== ""
              && foundry.utils.getProperty(prof, "properties.two") !== true
              && foundry.utils.getProperty(prof, "melee") === true,
            ).map((prof) => {
              const stub = prof.advancement === ""
                ? prof.foundryValue
                : `${prof.advancement}:${prof.foundryValue}`;
              return stub;
            }).filter((stub) => stub !== undefined);
            parsedWeaponsProficiencies.choices.push(...weapons);
          } else {
            logger.warn(`unknown weapon group choices ${choiceMatch[2]}`);
          }
        } else {
          const group = AdvancementHelper.getWeaponGroup(match);
          if (group) {
            parsedWeaponsProficiencies.grants.push(group);
          } else {
            const stub = AdvancementHelper.getWeaponAdvancementValue(match);
            if (stub) {
              parsedWeaponsProficiencies.grants.push(stub);
            }
          }
        }
      }

      return parsedWeaponsProficiencies;
    }

    // Choose two types of weapons to be your kensei weapons: one melee weapon and one ranged weapon.
    const kenseiRegex = /Choose two types of weapons to be your kensei weapons/im;
    if (kenseiRegex.test(textDescription)) {
      parsedWeaponsProficiencies.number = 2;
      const weapons = DICTIONARY.actor.proficiencies.filter((prof) =>
        prof.type === "Weapon"
        && foundry.utils.getProperty(prof, "foundryValue") !== ""
        && foundry.utils.getProperty(prof, "properties.spc") !== true
        && (foundry.utils.getProperty(prof, "properties.hvy") !== true || prof.name === "Longbow"),
      ).map((prof) => {
        const stub = prof.advancement === ""
          ? prof.foundryValue
          : `${prof.advancement}:${prof.foundryValue}`;
        return stub;
      }).filter((stub) => stub !== undefined);
      parsedWeaponsProficiencies.choices.push(...weapons);
    }

    return parsedWeaponsProficiencies;
  }

  // static parseHTMLExpertises(description) {
  //   const parsedExpertises = {
  //     choices: [],
  //     grants: [],
  //     number: 2,
  //   };

  //   const dom = utils.htmlToDocumentFragment(description);

  //   // At 1st level, choose two of your skill proficiencies, or one of your skill proficiencies and your proficiency with thieves’ tools. Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies.
  //   // At 6th level, you can choose two more of your proficiencies (in skills or with thieves’ tools) to gain this benefit.
  //   // At 3rd level, choose two of your skill proficiencies. Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies.
  //   // At 6th level, choose two more of your skill proficiencies, or one more of your skill proficiencies and your proficiency with thieves’ tools. Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies.
  // // Choose one skill in which you have proficiency. You gain expertise with that skill,
  // Your proficiency bonus is doubled for any check you make with the chosen skills.

  // parse expertises

  //   return parsedExpertises;
  // }


  /** Decodes the entities DDB leaves in descriptions ("The spell&rsquo;s") so matched text reads as prose. */
  static #decodeEntities(text: string): string {
    return text
      .replace(/&(?:rsquo|#8217);/g, "’")
      .replace(/&(?:lsquo|#8216);/g, "‘")
      .replace(/&(?:rdquo|#8221);/g, "”")
      .replace(/&(?:ldquo|#8220);/g, "“")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&");
  }

  /** The abilities a feat's "Increase your Intelligence, Wisdom, or Charisma score by 1" offers, or null when it names none. */
  static #increasedAbilities(text: string): string[] | null {
    const names = DICTIONARY.actor.abilities.map((ability) => ability.long).join("|");
    const match = text.match(new RegExp(`\\bIncrease your ((?:${names})(?:(?:,|,? or) (?:${names}))*)(?: scores?)? by\\b`, "i"));
    if (!match) return null;
    const abilities = [...match[1].matchAll(new RegExp(names, "gi"))]
      .map((name) => DICTIONARY.actor.abilities.find((ability) => ability.long === name[0].toLowerCase())?.value)
      .filter((value): value is T5eAbility => value !== undefined);
    return [...new Set(abilities)];
  }

  static parseHTMLSpellCastingAbilities(description: string) {
    const result: ISpellCastingAbilitiesParseResponse = {
      hint: "",
      abilities: [],
      properties: [],
      concentration: true,
    };

    const properties = new Set<I5eActivityCastSpellProperties>();

    // Wisdom is your spellcasting ability for these spells.
    // Intelligence, Wisdom, or Charisma is your spellcasting ability for it
    // Intelligence, Wisdom, or Charisma is your spellcasting ability for the spells you cast with this trait
    // Intelligence, Wisdom, or Charisma is your spellcasting ability for these spells when you cast them with this trait
    // Constitution is your spellcasting ability for this spell.
    const abilityRegex = /(Intelligence, Wisdom, or Charisma|Intelligence|Wisdom|Charisma|Constitution) is your spellcasting ability for/i;
    const abilityMatches = abilityRegex.exec(description);
    if (abilityMatches) {
      if (abilityMatches[1].includes("Intelligence, Wisdom, or Charisma")) {
        result.hint = "You can choose Intelligence, Wisdom, or Charisma as your spellcasting ability for these spells.";
      }
      result.abilities = abilityMatches[1].replace(" or ", ",").replaceAll(",,", ",").split(",").map((ability) =>
        ability.trim().toLowerCase().substring(0, 3),
      );
    } else {
      const text = AdvancementHelper.#decodeEntities(AdvancementHelper.stripDescription(description)).replace(/\s+/g, " ");
      // The spell’s / The spells’ / Its spellcasting ability is the ability increased by this feat.
      // Your spellcasting ability for the spell is the ability increased by this feat.
      // The spellcasting ability for this feat’s spells is the ability increased by this feat.
      const increasedMatch = text.match(/\b(?:The|Its|Your)\b[^.]*?\bspellcasting ability\b[^.]*?\bis the ability increased by this feat\./i);
      // the spell uses the same spellcasting ability (Otherworldly Presence goes on to name it)
      const otherTraitMatch = text.match(/When you cast it with this trait, the spell uses the same spellcasting ability\b[^.]*\./i);
      if (increasedMatch) {
        result.hint = increasedMatch[0];
        // the feat's own increase names the choice (Coven Witch: Intelligence or Wisdom); "one ability score
        // of your choice" names none, so the mental abilities stand in as the official modules use
        result.abilities = AdvancementHelper.#increasedAbilities(text) ?? ["int", "wis", "cha"];
      } else if (otherTraitMatch) {
        result.hint = otherTraitMatch[0];
        result.abilities = ["int", "wis", "cha"];
      }
    }

    const noComponentsRegex = /None of these spells require spell components|no component|no spell components/i;
    if (noComponentsRegex.test(description)) {
      properties.add("material");
      properties.add("vocal");
      properties.add("somatic");
    }

    const noMaterialSearch = new RegExp(/no material component|without requiring material component/);
    const noMaterialMatch = noMaterialSearch.test(description);
    if (noMaterialMatch) {
      properties.add("material");
    }

    const noConcentrationSearch = new RegExp(/no concentration|no material components or concentration|no spell components or concentration/);
    const noConcentrationMatch = noConcentrationSearch.test(description);
    if (noConcentrationMatch) {
      result.concentration = false;
      properties.add("concentration");
    }

    result.properties = Array.from(properties);

    return result;
  }

  // a cast that spends no slot: "without expending a spell slot", or 2014 Telepathic's "requiring no spell slot"
  static #NO_SLOT_CAST = /without (?:expending |using )?a spell slot|requiring no spell slot/i;

  // words that never appear in a spell name, so a capture holding one is prose that ran past the name
  static #NOT_A_SPELL_NAME = /\b(?:you|your|yourself|with this|trait|feature|feat|level|times|rest|slot|slots|spell list|choice|chosen|listed|school|other|which|when|while|until|if|using|without(?! trace)|each|these|this|them|it|that|those|either|both|one of|associated|following|once|again|any|additional|more|new|prepared|rituals?|whether|except|bard|cleric|druid|paladin|ranger|sorcerer|warlock|wizard|artificer|magus)\b|\d|^(?:to|in|but|and|or|of|for|as|on|at|by|from|with|what)\b|^(?:the|a|an|spells?|cantrips?)$/i;

  /**
   * Text the spell parsers read: reference links, DDB [spell] tags and non-breaking spaces removed.
   * Apostrophe entities inside a DDB tag ("[spells]Otto&rsquo;s Irresistible Dance[/spell]") survive
   * the HTML to text pass, so they are decoded here.
   */
  static spellParseText(description: string): string {
    return AdvancementHelper.stripDescription(description)
      .replace(/\[\/?spells?\]/gi, "")
      .replace(/&nbsp;|\u00a0/g, " ")
      .replace(/&[rl]squo;/g, "’")
      .replaceAll("*", "")
      .replace(/[ \t]+/g, " ");
  }

  static #sentences(text: string): string[] {
    // no spell name contains a full stop, so sentence boundaries bound every spell capture
    return text
      .split(/(?<=[.!?;])\s+|\n+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence !== "");
  }

  static #LEVEL_PHRASE = String.raw`\b(?:(?:starting at|when you reach|beginning at|once you reach) (?:character )?(?:level (\d+)|(\d+)(?:st|nd|rd|th) level)|at character level (\d+))\b`;

  /** Character level a sentence gates its spells behind ("Starting at 3rd level", "When you reach character level 5"). */
  static #sentenceLevel(sentence: string): number | null {
    const match = sentence.match(new RegExp(AdvancementHelper.#LEVEL_PHRASE, "i"));
    if (!match) return null;
    return parseInt(match[1] ?? match[2] ?? match[3]);
  }

  /** The level the last level phrase of a sentence prefix gates ("..., and starting at character level 5 you ..."). */
  static #levelBefore(prefix: string): number | null {
    const match = [...prefix.matchAll(new RegExp(AdvancementHelper.#LEVEL_PHRASE, "gi"))].at(-1);
    if (!match) return null;
    return parseInt(match[1] ?? match[2] ?? match[3]);
  }

  /** Uses a sentence gives its spells, or null when it says nothing about how often they can be cast. */
  static #sentenceAmount(sentence: string): string | null {
    if ((/an unlimited number of times|\bat will\b/i).test(sentence)) return "";
    if ((/a number of times equal to half your proficiency bonus/i).test(sentence)) return "floor(@prof / 2)";
    if ((/a number of times (?:per day )?equal to your proficiency bonus/i).test(sentence)) return "@prof";
    const modifier = sentence.match(/a number of times equal to your (strength|dexterity|constitution|intelligence|wisdom|charisma) modifier/i);
    if (modifier) {
      const ability = DICTIONARY.actor.abilities.find((a) => a.long === modifier[1].toLowerCase());
      if (ability) return `max(1, @abilities.${ability.value}.mod)`;
    }
    // a count, not a multiplier ("its range is twice normal", "equal to twice your level", "three times as many")
    if ((/(?<!equal to )\btwice\b(?! (?:as|the|your|its|their|that|normal)\b)/i).test(sentence)) return "2";
    if ((/(?<!equal to )\bthree times\b(?! (?:as|the|your|its|their|that|normal)\b)/i).test(sentence)) return "3";
    if (AdvancementHelper.#statesCastLimit(sentence)) return "1";
    return null;
  }

  /**
   * True when text limits a cast to once or to once per rest. "(minimum of once)" is a floor on an ability
   * modifier count, "once per turn" a rate and "you can take this feat more than once" a repeat, so none
   * counts; "must finish a long rest before you can cast" and "until you finish a Short or Long Rest" both do.
   */
  static #statesCastLimit(text: string): boolean {
    const cleaned = text
      .replace(/\(minimum of once\)/gi, "")
      .replace(/\bmore than once\b/gi, "")
      .replace(/\bonce (?:per turn|on each of your turns|during each of your turns)\b/gi, "");
    return (/\bonce\b|finish a (?:long|short)(?: or long)? rest/i).test(cleaned);
  }

  /**
   * True when any sentence of a description limits a cast, by the same rule the grant parser applies.
   * The spell grant audits use it to find grants that came out unlimited beside a stated limit.
   * @param {string} description  Raw feature HTML.
   */
  static descriptionStatesCastLimit(description: string): boolean {
    return AdvancementHelper.#sentences(AdvancementHelper.spellParseText(description))
      .some((sentence) => AdvancementHelper.#statesCastLimit(sentence));
  }

  /** "sr" when a sentence restores its casts on a short (or long) rest; a long rest is the default. */
  static #sentencePeriod(sentence: string): "sr" | null {
    return (/short or long rest|finish a short rest/i).test(sentence) ? "sr" : null;
  }

  static #cleanSpellName(name: string): string {
    return name
      .toLowerCase()
      .replace(/\s*\([^)]*\)/g, "")
      .replace(/^(?:either |both )?(?:the |a |an )?(?:spells? )?/, "")
      .replace(/\s+(?:spells?|cantrips?)$/, "")
      .replace(/[.,;:]+$/, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Splits "detect magic and disguise self" or "animal friendship, animal messenger, and speak with
   * animals" into spell names, keeping names such as purify food and drink whole.
   */
  static splitSpellNames(text: string): string[] {
    let working = text.toLowerCase();
    const kept: string[] = [];
    for (const name of DICTIONARY.parsing.spellNamesWithConjunctions) {
      if (!working.includes(name)) continue;
      working = working.replaceAll(name, `@@${kept.length}@@`);
      kept.push(name);
    }
    return working
      .split(/\s*,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+/)
      .map((part) => part.replace(/@@(\d+)@@/g, (_match, index) => kept[parseInt(index)]))
      .map((part) => AdvancementHelper.#cleanSpellName(part))
      .filter((part) => part !== "");
  }

  /** False for captures that are prose rather than a spell name (a sentence that ran on, a pronoun). */
  static isPlausibleSpellName(name: string): boolean {
    const cleaned = name.trim();
    if (cleaned === "") return false;
    if (cleaned.split(/\s+/).length > 6) return false;
    return !AdvancementHelper.#NOT_A_SPELL_NAME.test(cleaned);
  }

  /**
   * Spells a description grants by casting: "you can cast the jump spell with this trait",
   * "Starting at 5th level, you can also cast misty step with it", "you can cast each of these spells
   * once". Each sentence is read on its own, so one grant cannot swallow the next. Sentences that only
   * refer back to spells already named ("Once you cast jump or misty step with this trait…", "You can
   * cast each of these spells once…") set the uses of those spells instead of adding grants.
   * A free cast the text never limits is unlimited (`amount` ""), unless `defaultAmount` says otherwise.
   */
  static parseSpellCastGrants(text: string, { defaultAmount = "" }: { defaultAmount?: string | null } = {}): ISpellAdvancementGrant[] {
    const grants: ISpellAdvancementGrant[] = [];
    // names from "cast X" that no sentence has yet marked as a free or innate cast
    const unconfirmed = new Set<string>();
    // names whose own sentence gives a free cast and says nothing more; a limit elsewhere in the text
    // belongs to another benefit (Hidden in Plain Sight's Vanish), so it must not reach them
    const selfContained = new Set<string>();
    // names some sentence gives a free, limited, at will, innate or sorcery point cast; a learned spell no sentence
    // frees is cast with spell slots
    const freeCasts = new Set<string>();
    // the grants the latest sentence with a cast or learn capture created or referred back to
    let lastSentenceGrants: ISpellAdvancementGrant[] = [];
    // "pass without trace" is the one spell name holding a terminator word
    const castRegex = /\byou (?:also )?(?:can|gain the ability to|have the ability to|learn to) (?:also )?cast (?:the spells? |spells? )?(.+?)(?= spells?\b| cantrips?\b| once\b| an unlimited number| on (?:yourself|itself|a|an|one|any)\b| as an? \d| as a bonus| as (?:a )?rituals?\b| but\b| with this (?:trait|feat|feature)| with it\b| with a spell slot\b| by spending\b| using\b| without\b(?! trace)|,? requiring\b| a number of times| at will|;|\.|$)/gi;
    const learnRegex = /\byou (?:also )?learn the ([^.,;]+?) spells?\b/gi;
    // "You always have the Detect Thoughts spell prepared": a grant only once a free cast confirms it, as for "you
    // can cast X"; a spell that is only prepared is cast with spell slots and needs no grant
    const preparedRegex = /\byou (?:also |thereafter )?always have the ([^.;()]+?) spells? prepared\b/gi;
    // "you can cast X" alone is often a reminder of normal casting (Divine Smite "without using a bonus
    // action"); only a free, limited, innate or sorcery point cast is a grant
    const freeCastRegex = /without (?:expending |using )?a spell slot|requiring no spell slot|\bonce\b|a number of times|an unlimited number of times|\bat will\b|(?:until|when) you finish a (?:long|short)(?: or long)? rest|with this trait|\bwith it\b|by spending \d+ sorcery points?/i;

    for (const sentence of AdvancementHelper.#sentences(text)) {
      const level = AdvancementHelper.#sentenceLevel(sentence) ?? 1;
      const amount = AdvancementHelper.#sentenceAmount(sentence);
      const period = amount ? AdvancementHelper.#sentencePeriod(sentence) : null;
      // "you can cast it by spending 2 sorcery points or by expending a spell slot" (Eyes of the Dark)
      const sorceryPoints = sentence.match(/\bby spending (\d+) sorcery points?\b/i);
      // "You expend a spell slot as normal, and you can cast this spell in this way only once per turn"
      const freeCast = freeCastRegex.test(sentence) && !(/spell slot as normal/i).test(sentence);
      const applySentence = (grant: ISpellAdvancementGrant) => {
        if (amount !== null) {
          grant.amount = amount;
          if (period) grant.period = period;
          selfContained.delete(grant.name);
        }
        if (sorceryPoints) grant.sorceryPoints = parseInt(sorceryPoints[1]);
        if (freeCast || amount !== null || sorceryPoints) freeCasts.add(grant.name);
      };
      // in the order the sentence names them, so "you always have the Detect Magic and Identify spells prepared, and
      // you can cast them" reads the prepared spells before the pronoun that refers to them
      const captures = [
        ...[...sentence.matchAll(castRegex)].map((match) => ({ capture: match[1], learned: false, level, index: match.index })),
        // "levels 3 and 5, you learn the X spell and the Y spell" is read by the level pair parser
        ...[...((/levels?\s+\d+\s+and\s+\d+/i).test(sentence) ? [] : sentence.matchAll(learnRegex))]
          .map((match) => ({ capture: match[1], learned: true, level, index: match.index }))
          .filter(({ capture }) => !(/cantrip/i).test(capture)),
        // "you always have the Charm Person spell prepared, and starting at character level 5 you always have the
        // Invisibility spell prepared" (Ashen Legacy): each prepared spell takes the level stated before it
        ...[...sentence.matchAll(preparedRegex)].map((match) => ({
          capture: match[1],
          learned: false,
          level: AdvancementHelper.#levelBefore(sentence.slice(0, match.index)) ?? level,
          index: match.index,
        })),
      ].sort((a, b) => a.index - b.index);
      const grantsBefore = grants.length;
      const sentenceGrants: ISpellAdvancementGrant[] = [];
      for (const { capture, learned, level: captureLevel } of captures) {
        // "hex, and you regain the ability…": keep the listed names up to the first piece of prose
        const names: string[] = [];
        for (const name of AdvancementHelper.splitSpellNames(capture)) {
          if (!AdvancementHelper.isPlausibleSpellName(name)) break;
          names.push(name);
        }
        if (names.length === 0) {
          // a pronoun such as "each of these" or "it": the sentence sets the uses of what came before, the spells
          // this sentence named when it named any (the Old Man mask's "them" is its own two spells, not the Fish's)
          const targets = AdvancementHelper.#backReferenceTargets(capture, sentenceGrants.length > 0 ? sentenceGrants : grants);
          for (const grant of targets) {
            const confirms = freeCast && unconfirmed.has(grant.name);
            applySentence(grant);
            if (freeCast) unconfirmed.delete(grant.name);
            // "You always have the Polymorph spell prepared. With this feature, you can cast it ... without expending a
            // spell slot": the free cast of that one spell stands on its own, as it would in the spell's own sentence. A
            // plural reference stays open to a later limit ("one of the spells ... Once you cast the spell", Seeker)
            if (confirms && targets.length === 1 && amount === null && AdvancementHelper.#NO_SLOT_CAST.test(sentence)) {
              selfContained.add(grant.name);
            }
          }
          sentenceGrants.push(...targets);
          continue;
        }
        // "You learn the sacred flame spell, which doesn't count against the number of cantrips you know"
        const learnedCantrip = learned && (/cantrip/i).test(sentence);
        for (const name of names) {
          const existing = grants.find((grant) => grant.name === name);
          if (existing) {
            if (freeCast) freeCasts.add(name);
            // "You always have the Command spell prepared. ... you can cast Command as a Bonus Action without expending
            // a spell slot": the free cast named again confirms the spell the earlier sentence only made prepared
            if (freeCast && unconfirmed.has(name)) {
              unconfirmed.delete(name);
              applySentence(existing);
              if (amount === null && AdvancementHelper.#NO_SLOT_CAST.test(sentence)) selfContained.add(name);
            }
            sentenceGrants.push(existing);
            continue;
          }
          const grant: ISpellAdvancementGrant = { level: captureLevel, name, amount: learnedCantrip ? "" : undefined };
          if (learnedCantrip) freeCasts.add(name);
          applySentence(grant);
          grants.push(grant);
          sentenceGrants.push(grant);
          if (!learned && !freeCast) unconfirmed.add(name);
          // "with this trait" is an innate cast whose limit usually follows; only "without a spell slot" stands alone
          if (amount === null && AdvancementHelper.#NO_SLOT_CAST.test(sentence)) selfContained.add(name);
        }
      }

      // "When you reach character level 3, you also always have the See Invisibility spell prepared and can cast it
      // the same way" (the Dragonmarks): the new spell takes the free cast of the confirmed spell named before it
      if ((/\bcast (?:it|them) (?:in )?the same way\b/i).test(sentence)) {
        const reference = grants.slice(0, grantsBefore).filter((grant) => !unconfirmed.has(grant.name)).at(-1);
        if (reference) {
          for (const grant of grants.slice(grantsBefore)) {
            grant.amount = reference.amount;
            if (reference.period) grant.period = reference.period;
            unconfirmed.delete(grant.name);
            if (freeCasts.has(reference.name)) freeCasts.add(grant.name);
          }
        }
      }

      // "Free Casting. You can cast Magic Missile without a spell slot. You can do so a number of times equal
      // to your Intelligence modifier", "If you do so, you can't do so again until you finish a Short or Long Rest",
      // "You can cast animate dead without using a spell slot. Once you do so, you can't cast it in this way
      // again until you finish a long rest": "do so" is the cast the previous grant sentence gave, so it
      // limits every spell that sentence named
      const latest = grants.at(-1);
      if (captures.length === 0 && latest && (/\b(?:you can|if you|once you|when you|after you) do so\b/i).test(sentence)) {
        for (const grant of (lastSentenceGrants.length > 0 ? lastSentenceGrants : [latest])) applySentence(grant);
      }
      if (captures.length > 0) lastSentenceGrants = sentenceGrants;
      if (latest && (/regain one expended use when you finish a short rest/i).test(sentence)) {
        latest.shortRestRecovery = "1";
      }

      // Once you cast jump or misty step with this trait, you can't cast that spell with it again until you finish a long rest.
      const onceMatch = sentence.match(/\bonce you (?:have )?cast (.+?)(?= with\b| using\b| in this way| this way|,|\.|$)/i);
      if (onceMatch) {
        const names = AdvancementHelper.splitSpellNames(onceMatch[1]).filter((name) => AdvancementHelper.isPlausibleSpellName(name));
        const targets = names.length > 0
          ? grants.filter((grant) => names.includes(grant.name))
          : AdvancementHelper.#backReferenceTargets(onceMatch[1], grants);
        const oncePeriod = AdvancementHelper.#sentencePeriod(sentence);
        for (const grant of targets) {
          grant.amount = "1";
          if (oncePeriod) grant.period = oncePeriod;
          unconfirmed.delete(grant.name);
          selfContained.delete(grant.name);
          freeCasts.add(grant.name);
        }
      }
    }

    const confirmed = grants.filter((grant) => !unconfirmed.has(grant.name));
    // a description that limits its casts anywhere applies that limit to grants that did not say
    const limitSentence = AdvancementHelper.#sentences(text).find((sentence) => AdvancementHelper.#statesCastLimit(sentence));
    const limitPeriod = limitSentence ? AdvancementHelper.#sentencePeriod(limitSentence) : null;
    // "You can't use this feature again until…" (The Third Eye), "to use your Invoke Hell again", "Once you use
    // this benefit, you can't use it again", "You can use this feature a number of times equal to your Strength
    // modifier" (Dimensional Duel): the cast is what the feature does, so it spends the feature's uses
    const featureUseRegex = /\b(?:once|after) you use this (?:feature|benefit)\b|\buse (?:this (?:feature|benefit)|your [a-z' ]+?) again\b|\buse this (?:feature|benefit) a number of times\b/i;
    const featureSentence = AdvancementHelper.#sentences(text)
      .find((sentence) => featureUseRegex.test(sentence) && AdvancementHelper.#sentenceAmount(sentence));
    const featureAmount = featureSentence ? AdvancementHelper.#sentenceAmount(featureSentence) : null;
    const featurePeriod = featureSentence ? AdvancementHelper.#sentencePeriod(featureSentence) : null;
    for (const grant of confirmed) {
      // a spell paid for with sorcery points has no free casts to count
      if (grant.sorceryPoints !== undefined) {
        grant.amount = "";
        delete grant.period;
        continue;
      }
      if (grant.amount !== undefined) continue;
      if (featureAmount && selfContained.has(grant.name)) {
        grant.amount = featureAmount;
        grant.featureUses = true;
        if (featurePeriod) grant.period = featurePeriod;
      } else if (limitSentence && !selfContained.has(grant.name)) {
        grant.amount = "1";
        if (limitPeriod) grant.period = limitPeriod;
      } else if (defaultAmount !== null) {
        grant.amount = defaultAmount;
      } else {
        delete grant.amount;
      }
      if (!freeCasts.has(grant.name)) grant.slotCast = true;
    }
    return confirmed;
  }

  /** "1" when the text gives a free cast that comes back on a rest (Fey Touched), otherwise no uses. */
  static #freeCastAmount(text: string): string {
    return AdvancementHelper.#NO_SLOT_CAST.test(text) && (/\bonce\b|finish a (?:long|short) rest/i).test(text)
      ? "1"
      : "";
  }

  static #CHOICE_COUNTS: Record<string, number> = { one: 1, two: 2, three: 3 };

  /**
   * Chosen spells restricted to schools or to a spell list named earlier in the text:
   * "one 1st-level spell of your choice. The 1st-level spell must be from the divination or enchantment
   * school of magic", "two 1st-level spells of your choice. The 1st-level spells must be from the
   * divination, conjuration, or transmutation school of magic" (Coven Witch), "Choose two level 1
   * spells from the Enchantment or Illusion school of magic" (Trickster's Toolbox),
   * "you learn one 1st-level spell of your choice from that list".
   */
  static #restrictedSpellChoices(text: string): ISpellAdvancementChoice[] {
    const choices: ISpellAdvancementChoice[] = [];
    const amount = AdvancementHelper.#freeCastAmount(text);
    const schoolRegexes = [
      /\b(one|two|three) (\d)(?:st|nd|rd|th)-level spells? of your choice\. The \d(?:st|nd|rd|th)-level spells? must be from the (\w+(?:, \w+)*(?:,? or \w+)?) school of magic/gi,
      /\bchoose (one|two|three) level (\d) spells? from the (\w+(?:, \w+)*(?:,? or \w+)?) school of magic/gi,
    ];
    for (const regex of schoolRegexes) {
      for (const match of text.matchAll(regex)) {
        const schools = match[3]
          .split(/,\s*(?:or\s+)?|\s+or\s+/)
          .map((name) => DICTIONARY.spell.schools.find((school) => school.name === name.toLowerCase())?.id)
          .filter((id): id is string => id !== undefined);
        if (schools.length === 0) continue;
        const count = AdvancementHelper.#CHOICE_COUNTS[match[1].toLowerCase()];
        choices.push({ level: parseInt(match[2]), spellList: "", amount, schools, ...(count > 1 ? { count } : {}) });
      }
    }

    // You learn one cantrip of your choice from the artificer spell list, and you learn one 1st-level spell of your choice from that list.
    const listMatch = text.match(/from the (\w+) spell list/i);
    const fromThatList = text.match(/one (\d)(?:st|nd|rd|th)-level spell of your choice from that list/i);
    if (listMatch && fromThatList) {
      choices.push({ level: parseInt(fromThatList[1]), spellList: listMatch[1].toLowerCase(), amount });
    }
    return choices;
  }

  /**
   * "You always have the Disguise Self and Hex spells prepared. You can cast each spell once without a
   * spell slot": always prepared spells with one free cast.
   */
  static #alwaysPreparedGrants(text: string): ISpellAdvancementGrant[] {
    // You always have the Otto’s Irresistible Dance spell prepared. You can cast it once without a spell slot,
    const alwaysPreparedRegex = /(?:When you reach (\d)(?:st|nd|rd|th) level, )?You always have the ([^.]+?) spell(?:s)? prepared\. (?:You can cast (?:it|each spell) (.+?) without a spell slot|cast (.+?) without expending a spell slot|You can cast the spell (.+?) without a spell slot,)/i;
    const match = text.match(alwaysPreparedRegex);
    if (match) {
      const level = match[1] ? parseInt(match[1]) : 1;
      return AdvancementHelper.splitSpellNames(match[2] ?? match[3])
        .filter((name) => AdvancementHelper.isPlausibleSpellName(name))
        .map((name) => ({ level, name, amount: "1" }));
    }

    // Choose one level 1 spell from the Illusion or Necromancy school of magic. You always have that spell and the Invisibility spell prepared.
    // Choose two level 1 spells from the Enchantment or Illusion school of magic. You always have those spells and the Hideous Laughter spell prepared.
    const withChoiceMatch = text.match(/You always have (?:that spell|those spells) and the ([^.]+?) spells? prepared\./i);
    if (!withChoiceMatch) return [];
    const amount = AdvancementHelper.#freeCastAmount(text);
    return AdvancementHelper.splitSpellNames(withChoiceMatch[1])
      .filter((name) => AdvancementHelper.isPlausibleSpellName(name))
      .map((name) => ({ level: 1, name, amount }));
  }

  /** "When you reach character levels 3 and 5, you learn the Ice Knife spell and the Flame Blade spell, respectively." */
  static #levelPairGrants(text: string): ISpellAdvancementGrant[] {
    const grants: ISpellAdvancementGrant[] = [];
    const levelPairRegex = /levels?\s+(\d+)\s+and\s+(\d+)[^.]*?the\s+([^.]+?)\s+spell\s+and\s+the\s+([^.]+?)\s+spell/gi;
    for (const match of text.matchAll(levelPairRegex)) {
      for (const [level, name] of [[match[1], match[3]], [match[2], match[4]]]) {
        const spell = AdvancementHelper.#cleanSpellName(name);
        if (!AdvancementHelper.isPlausibleSpellName(spell) || grants.some((grant) => grant.name === spell)) continue;
        grants.push({ level: parseInt(level), name: spell, amount: "1" });
      }
    }
    return grants;
  }

  /** The grants a pronoun refers to: "it" or "that spell" is the latest one, "these" or "either" all of them. */
  static #backReferenceTargets(reference: string, grants: ISpellAdvancementGrant[]): ISpellAdvancementGrant[] {
    if (grants.length === 0) return [];
    const singular = (/^(?:it|this|that|the)(?: spell)?$/i).test(reference.trim());
    return singular ? [grants[grants.length - 1]] : grants;
  }

  /**
   * A granted cantrip with a fallback for characters who already know it is a choice, as in the
   * official Cold Caster: the named cantrip in the pool and the fallback's list as the restriction.
   *   "You learn the Ray of Frost cantrip. If you already know it, you learn a different Wizard
   *   cantrip of your choice."
   *   "You know the Mending cantrip or another if you already know it." (no list: any cantrip)
   * Only a lone grant with no other cantrip choice is changed, so the restriction belongs to it.
   * "If you already know this spell, its range increases" is not a choice and is left alone.
   */
  static #grantWithAlternativeToChoice(result: IParsedSpellAdvancementData, text: string) {
    if (result.cantripGrants.length !== 1 || result.cantripChoices.length > 0 || result.spellListCantripChoice) return;
    const listed = text.match(/If you already know (?:it|this cantrip|that cantrip|the [\w' ]+ cantrip),? you (?:instead )?learn (?:a|another|one) (?:different |other )?(\w+) cantrip/i);
    const unlisted = text.match(/cantrip,? or another(?: cantrip)? if you already know it/i);
    if (!listed && !unlisted) return;
    result.cantripChoices = [result.cantripGrants[0]];
    result.cantripGrants = [];
    result.spellListCantripChoice = listed ? listed[1].toLowerCase() : null;
    result.spellListCantripChoiceNum = 1;
    if (result.hint === "") {
      const sentence = (listed ?? unlisted)![0];
      const fallbackStart = text.lastIndexOf(".", text.indexOf(sentence));
      // the listed fallback is its own sentence after the grant, so the hint starts at the grant
      const start = listed ? text.lastIndexOf(".", fallbackStart - 1) : fallbackStart;
      const end = text.indexOf(".", text.indexOf(sentence) + sentence.length);
      result.hint = text.slice(start + 1, end < 0 ? undefined : end + 1).trim();
    }
  }

  /** Drops parsed names that are prose rather than spells, warning so a missed spell is visible. */
  static #dropImplausibleSpellNames(result: IParsedSpellAdvancementData, description: string) {
    const keep = (name: string) => {
      if (AdvancementHelper.isPlausibleSpellName(name)) return true;
      logger.warn(`Ignoring "${name}" parsed as a spell name`, { description });
      return false;
    };
    const clean = (name: string) => AdvancementHelper.#cleanSpellName(name);
    result.cantripGrants = result.cantripGrants.map(clean).filter(keep);
    result.cantripChoices = result.cantripChoices.map(clean).filter(keep);
    result.spellGrants = result.spellGrants
      .map((grant) => ({ ...grant, name: clean(grant.name) }))
      .filter((grant) => keep(grant.name));
  }


  static parseHTMLSpellAdvancementDataForTraits(description: string) {
    const result: IParsedSpellAdvancementData = {
      spellListCantripChoice: null,
      spellListCantripChoiceNum: null,
      spellListChoiceReplace: false,
      cantripChoices: [],
      cantripGrants: [],
      spellGrants: [],
      spellChoices: [],
      hint: "",
    };
    const spellsAdded = new Set();
    const strippedDescription = AdvancementHelper.spellParseText(description);

    // You also know the Poison Spray cantrip.
    // You know the shocking grasp cantrip.
    // You know the druidcraft cantrip.
    // You know the mage hand cantrip, and the hand is invisible when you cast the cantrip with this trait.
    // You learn the mend plants* and shillelagh cantrips.
    // You learn the spare the dying cantrip and can cast it as a bonus action.
    // You learn the guidance cantrip, which doesn’t
    const cantripGrantKnowRegex = /You (?:also )?(?:learn|know) the ([\w /]+) cantrip/ig;
    const cantripKnowGrants = strippedDescription.matchAll(cantripGrantKnowRegex);
    for (const match of cantripKnowGrants) {
      // "You know the Shocking Grasp or Thunderclap cantrip (choose when you select this feat)"
      if ((/ or /i).test(match[1])) {
        for (const cantrip of match[1].split(/ or /i).map((name) => name.toLowerCase().trim())) {
          if (spellsAdded.has(cantrip)) continue;
          result.cantripChoices.push(cantrip);
          spellsAdded.add(cantrip);
        }
        continue;
      }
      const cantrips = match[1]
        .replace(" and ", ",")
        .replaceAll(",,", ",")
        .split(",")
        .map((cantrip) => cantrip.toLowerCase().trim());
      for (const cantrip of cantrips) {
        if (["it"].includes(cantrip)) continue;
        if (spellsAdded.has(cantrip)) continue;
        result.cantripGrants.push(cantrip);
        spellsAdded.add(cantrip);
      }
    }

    // You know one cantrip of your choice from the Sorcerer spell list.
    // you gain two cantrips of your choice from the wizard spell list
    // You learn two cantrips of your choice from the druid's spell list. (2014 Magic Initiate)
    const spellListRegex = /You (?:know|learn|gain) (\w+) cantrip(?:s)? of your choice from the (\w+)(?:['’]s)? spell list/i;
    const spellListMatch = strippedDescription.match(spellListRegex);

    if (spellListMatch) {
      result.hint = `${spellListMatch[0]}.`;
      result.spellListCantripChoice = spellListMatch[2].toLowerCase();
      const numberMatch = DICTIONARY.numbers.find((num) => spellListMatch[1].toLowerCase() === num.natural);
      result.spellListCantripChoiceNum = numberMatch ? numberMatch.num : 1;
    }

    // You know one of the following cantrips of your choice: dancing lights, light, or sacred flame.
    // Homebrew traits sometimes use a semicolon or other punctuation after "choice".
    if (strippedDescription.includes("one of the following cantrips of your choice")) {
      const choices = strippedDescription.split(/one of the following cantrips of your choice[:;]?/)
        .slice(1)[0]
        .split(".")[0]
        .replace(" or ", ",")
        .replaceAll(",,", ",")
        .split(",")
        .map((cantrip) => cantrip.toLowerCase().trim());
      for (const choice of choices) {
        if (spellsAdded.has(choice)) continue;
        result.cantripChoices.push(choice);
        spellsAdded.add(choice);
      }
    }

    // learn a cantrip of your choice: either druidcraft or thaumaturgy.
    if (strippedDescription.includes("learn a cantrip of your choice")) {
      const choices = strippedDescription.split("learn a cantrip of your choice")[1]
        .split(".")[0]
        .replace(":", "")
        .replace(" either ", "")
        .replace(" or ", ",")
        .replaceAll(",,", ",")
        .split(",")
        .map((cantrip) => cantrip.toLowerCase().trim());
      for (const choice of choices) {
        if (spellsAdded.has(choice)) continue;
        result.cantripChoices.push(choice);
        spellsAdded.add(choice);
      }
    }

    // You can cast either the barkskin or spike growth spell once, and you must complete a long rest before you can cast either spell again
    // You gain the ability to cast the spell cure wounds without using a spell slot, up to a number of times equal to half your proficiency bonus
    // You also have the ability to cast Faerie Fire once per long rest. (homebrew)
    // Starting at 3rd level, you can cast the jump spell with this trait. Starting at 5th level, you can also cast the misty step spell with it.
    // You learn the misty step spell and one level 1 spell of your choice.
    // When you reach character levels 3 and 5, you learn the Ice Knife spell and the Flame Blade spell, respectively.
    const spellCastGrants = [
      ...AdvancementHelper.#levelPairGrants(strippedDescription),
      ...AdvancementHelper.parseSpellCastGrants(strippedDescription),
    ];
    for (const grant of spellCastGrants) {
      if (spellsAdded.has(grant.name)) continue;
      spellsAdded.add(grant.name);
      result.spellGrants.push(grant);
    }

    // from the Sorcerer spell list. Also, choose a level 1 spell from that spell list. You always have that spell prepared. You can cast it once without a spell slot,
    const spellListSpellRegex = /from the (\w+) spell list.*?choose a level (\d+) spell from that spell list/i;
    const spellListSpellMatch = strippedDescription.match(spellListSpellRegex);
    if (spellListSpellMatch) {
      const level = parseInt(spellListSpellMatch[2]);
      result.spellChoices.push({
        level: level,
        spellList: spellListSpellMatch[1].toLowerCase(),
        amount: "1",
      });
    }

    for (const grant of AdvancementHelper.#alwaysPreparedGrants(strippedDescription)) {
      if (spellsAdded.has(grant.name)) continue;
      spellsAdded.add(grant.name);
      result.spellGrants.push(grant);
    }

    const chooseSpellListRegex2 = /Choose a level (\d) spell from the (\w+) spell list. You always have that spell prepared. You can cast it once without a spell slo/i;
    const chooseSpellListMatch2 = strippedDescription.match(chooseSpellListRegex2);
    if (chooseSpellListMatch2) {
      result.spellChoices.push({
        level: parseInt(chooseSpellListMatch2[1]),
        spellList: chooseSpellListMatch2[2].toLowerCase(),
        amount: "1",
      });
    }

    result.spellChoices.push(...AdvancementHelper.#restrictedSpellChoices(strippedDescription));

    // Magic Initiate names its list once, for the cantrips, and the level 1 spell refers back to it:
    // 2024: "Choose a level 1 spell from the same list you selected for this feat's cantrips."
    // 2014: "In addition, choose one 1st-level spell from the druid's spell list. ... Once you cast it,
    // you must finish a long rest before you can cast it again using this feat."
    const sameListChoice = strippedDescription.match(/Choose a level (\d) spell from the same list you selected for this feat['’]s cantrips/i);
    const possessiveListChoice = strippedDescription.match(/choose one (\d)(?:st|nd|rd|th)-level spell from the (\w+)['’]s spell list/i);
    const featListChoice = sameListChoice
      ? { level: parseInt(sameListChoice[1]), spellList: result.spellListCantripChoice ?? "" }
      : possessiveListChoice
        ? { level: parseInt(possessiveListChoice[1]), spellList: possessiveListChoice[2].toLowerCase() }
        : null;
    if (featListChoice && !result.spellChoices.some((c) => c.level === featListChoice.level && c.spellList === featListChoice.spellList)) {
      const oncePerRest = (/Once you cast it, you must finish a long rest before you can cast it again/i).test(strippedDescription);
      result.spellChoices.push({
        ...featListChoice,
        amount: AdvancementHelper.#freeCastAmount(strippedDescription) || (oncePerRest ? "1" : ""),
      });
    }

    // "you can replace one of the spells you chose for this feat" is the 2024 feat wording
    const spellListChoiceReplace = /you can replace one of the spells you chose (?:with this feature|for this feat)/i;
    if (spellListChoiceReplace.test(strippedDescription)) {
      result.spellListChoiceReplace = true;
    }

    AdvancementHelper.#dropImplausibleSpellNames(result, description);
    AdvancementHelper.#grantWithAlternativeToChoice(result, strippedDescription);
    return result;
  }

  static parseHTMLSpellAdvancementData(description: string): IParsedSpellAdvancementData {
    const result: IParsedSpellAdvancementData = {
      spellListCantripChoice: null,
      cantripChoices: [],
      cantripGrants: [],
      spellGrants: [],
      spellChoices: [],
      hint: "",
    };
    const spellsAdded = new Set();
    const strippedDescription = AdvancementHelper.spellParseText(description);

    const spellListRegex = /You know one cantrip of your choice from the (\w+) spell list/i;
    const spellListMatch = strippedDescription.match(spellListRegex);

    if (spellListMatch) {
      result.hint = `You know one cantrip of your choice from the ${spellListMatch[1]} spell list.`;
      result.spellListCantripChoice = spellListMatch[1].toLowerCase();
    }

    // You know one of the following cantrips of your choice: dancing lights, light, or sacred flame.
    // Homebrew traits sometimes use a semicolon or other punctuation after "choice".
    if (strippedDescription.includes("one of the following cantrips of your choice")) {
      const choices = strippedDescription.split(/one of the following cantrips of your choice[:;]?/)
        .slice(1)[0]
        .split(".")[0]
        .replace(" or ", ",")
        .replaceAll(",,", ",")
        .split(",")
        .map((cantrip) => cantrip.toLowerCase().trim());
      for (const choice of choices) {
        if (spellsAdded.has(choice)) continue;
        result.cantripChoices.push(choice);
        spellsAdded.add(choice);
      }
    }

    // You also know the Poison Spray cantrip.
    // You know the shocking grasp cantrip.
    // You know the druidcraft cantrip.
    // You know the mage hand cantrip, and the hand is invisible when you cast the cantrip with this trait.
    const cantripGrantRegex = /You (?:also )?(?:learn|know) the ([\w /]+) cantrip/ig;
    const cantripGrants = strippedDescription.matchAll(cantripGrantRegex);
    for (const match of cantripGrants) {
      const cantrips = match[1]
        .replace(" and ", ",")
        .replaceAll(",,", ",")
        .split(",")
        .map((cantrip) => cantrip.toLowerCase().trim());
      for (const cantrip of cantrips) {
        if (spellsAdded.has(cantrip)) continue;
        result.cantripGrants.push(cantrip);
        spellsAdded.add(cantrip);
      }
    }

    // When you reach character levels 3 and 5, you learn the Ice Knife spell and the Flame Blade spell, respectively.
    for (const grant of AdvancementHelper.#levelPairGrants(strippedDescription)) {
      if (spellsAdded.has(grant.name)) continue;
      spellsAdded.add(grant.name);
      result.spellGrants.push(grant);
    }

    // Starting at 3rd level, you can cast the feather fall spell with this trait, without requiring a material component. Starting at 5th level, you can also cast the levitate spell with this trait, without requiring a material component.
    // When you reach 3rd level, you can cast the create or destroy water spell as a 2nd-level spell once with this trait, and you regain the ability to cast it this way when you finish a long rest
    // You can cast the detect magic and disguise self spells with this trait. Once you cast either of these spells with this trait, you can’t cast that spell with it again until you finish a long rest.
    // You can cast animal friendship an unlimited number of times with this trait, but you can target only snakes with it.
    // grants that state no limit keep no uses (lineage tables add theirs afterwards)
    for (const grant of AdvancementHelper.parseSpellCastGrants(strippedDescription, { defaultAmount: null })) {
      if (spellsAdded.has(grant.name)) continue;
      spellsAdded.add(grant.name);
      result.spellGrants.push(grant);
    }

    for (const grant of AdvancementHelper.#alwaysPreparedGrants(strippedDescription)) {
      if (spellsAdded.has(grant.name)) continue;
      spellsAdded.add(grant.name);
      result.spellGrants.push(grant);
    }

    // You also always have the Speak with Animals spell prepared. You can cast it without a spell slot a number of times equal to your Proficiency Bonus
    const alwaysPreparedProfRegex = /You (?:also )?always have the (.+?) spell prepared\. You can cast it without a spell slot a number of times equal to your Proficiency Bonus/ig;
    for (const match of strippedDescription.matchAll(alwaysPreparedProfRegex)) {
      const spell = match[1].toLowerCase().trim();
      if (spellsAdded.has(spell)) continue;
      spellsAdded.add(spell);
      result.spellGrants.push({
        level: 1,
        name: spell,
        amount: "@prof",
      });
    }

    result.spellChoices.push(...AdvancementHelper.#restrictedSpellChoices(strippedDescription));

    AdvancementHelper.#dropImplausibleSpellNames(result, description);
    AdvancementHelper.#grantWithAlternativeToChoice(result, strippedDescription);
    return result;
  }

  static parseHTMLPTagSpellAdvancementData({ description, species }: { description: string; species: string }): IParsedSpellAdvancementData {

    const dom = utils.htmlToDocumentFragment(description);

    const pTags = dom.querySelectorAll("p strong");

    let result;

    pTags.forEach((pTag) => {
      const textContent = pTag.textContent.trim().replace(".", "");
      if (textContent.toLowerCase() === species.toLowerCase()) {
        result = AdvancementHelper.parseHTMLSpellAdvancementData((pTag.parentNode as HTMLElement).innerHTML); ;
      }
    });
    return result || AdvancementHelper.parseHTMLSpellAdvancementData(description);

  }

  static parseHTMLTableSpellAdvancementData({ description, species }: { description: string; species: string }): IParsedSpellAdvancementData {
    const dom = utils.htmlToDocumentFragment(description);

    const rows = dom.querySelectorAll("table tbody tr");
    const lineages: { name: string; one: string; three: string; five: string }[] = [];

    rows.forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length >= 4) {
        const lineage = {
          name: cells[0].textContent.trim(),
          one: cells[1].textContent.trim(),
          three: cells[2].textContent.trim(),
          five: cells[3].textContent.trim(),
        };
        lineages.push(lineage);
      }
    });

    // DDB spells some option names differently from the table row (Cthonic vs Chthonic)
    const lineageMatch = lineages[SpeciesLineage.rowIndex(lineages.map((l) => l.name), species)];

    if (!lineageMatch) {
      // parsing the whole table would grant every lineage's spells
      logger.warn(`No lineage table row found for ${species}, no lineage spells will be granted`, { lineages });
      return AdvancementHelper.parseHTMLSpellAdvancementData("");
    }

    const adjustedDescription = `${lineageMatch.one}
Starting at 3rd level, you can cast the ${lineageMatch.three} spell with this trait.
Starting at 5th level, you can cast the ${lineageMatch.five} spell with this trait.`;

    const result = AdvancementHelper.parseHTMLSpellAdvancementData(adjustedDescription);

    // 2024 lineages: "You can cast it once without a spell slot" for the level 3 and 5 spells
    if ((/cast it once without a spell slot/i).test(AdvancementHelper.stripDescription(description))) {
      for (const grant of result.spellGrants) {
        if (grant.level > 1) grant.amount = "1";
      }
    }

    return result;
  }

  /**
   * The spells a species trait grants. A lineage table ("Choose a lineage from the Elven Lineages
   * table") grants the row `species` names, as does the one-row table a lineage option carries
   * (`lineageTable`, SpeciesLineage.optionDescription) when it has the level 3 and 5 columns.
   */
  static getHTMLDataForSpellAdvancements(description: string, species: string, { lineageTable = false } = {}): IParsedSpellAdvancementData {
    const htmlData = description.includes("Choose a lineage from the")
      || description.includes("Choose a legacy from the")
      || (lineageTable && (/<th[^>]*>\s*Level 5\s*<\/th>/i).test(description))
      ? AdvancementHelper.parseHTMLTableSpellAdvancementData({
        description,
        species,
      })
      : description.includes(" Choose one of the following options")
        ? AdvancementHelper.parseHTMLPTagSpellAdvancementData({
          description,
          species,
        })
        // : AdvancementHelper.parseHTMLSpellAdvancementData(description);
        : AdvancementHelper.parseHTMLSpellAdvancementDataForTraits(AdvancementHelper.#withoutChoiceTables(description));
    return htmlData;
  }

  /**
   * "Choose an ancestry from the Giantkin Ancestry table": every row's spells are in the table, but
   * DDB also gives the chosen row's benefits as traits of their own (Airstep, Crackling Personality),
   * so the table itself grants nothing and parsing it would grant every row's spells.
   */
  static #withoutChoiceTables(description: string): string {
    if (!(/Choose an? [a-z]+ from the [^.]+? table\b/i).test(AdvancementHelper.stripDescription(description))) return description;
    return description.replace(/<table[\s\S]*?<\/table>/gi, "");
  }

  static async getTraitSpellAdvancements({ name, species, description, is2024 }: { name: string; species: string; description: string; is2024: boolean }, spellLinks: IDDBSpellLink[]) {
    const advancements = [];
    const htmlData = AdvancementHelper.getHTMLDataForSpellAdvancements(description, species);

    const abilityData = AdvancementHelper.parseHTMLSpellCastingAbilities(description);
    const advancementName = name.toLowerCase().includes("spell")
      ? name
      : `${name} (Spells)`;

    const hint = htmlData.hint !== "" ? htmlData.hint : abilityData.hint;

    logger.debug(`Spell Advancement Data from ${name}`, {
      htmlData,
      this: this,
      trait: {
        description,
        name,
        fullName: species,
      },
      abilityData,
      name: advancementName,
      hint,
    });

    const cantripChoiceAdvancement = await AdvancementHelper.getCantripChoiceAdvancement({
      choices: htmlData.cantripChoices,
      abilities: abilityData.abilities,
      hint,
      name: advancementName,
      spellListChoice: htmlData.spellListCantripChoice,
      spellLinks,
      is2024,
    });
    if (cantripChoiceAdvancement) {
      advancements.push(cantripChoiceAdvancement);
    }

    const cantripGrantAdvancement = await AdvancementHelper.getCantripGrantAdvancement({
      choices: htmlData.cantripGrants,
      abilities: abilityData.abilities,
      hint,
      name: advancementName,
      spellLinks,
      is2024,
    });
    if (cantripGrantAdvancement) {
      advancements.push(cantripGrantAdvancement);
    }

    for (const spellGrant of htmlData.spellGrants) {
      const spellGrantAdvancement = await AdvancementHelper.getSpellGrantAdvancement({
        spellGrants: [spellGrant],
        abilities: abilityData.abilities,
        hint,
        name,
        spellLinks,
        is2024,
      });
      if (spellGrantAdvancement) {
        advancements.push(spellGrantAdvancement);
      }
      // TO DO: add cast via slot
    }

    logger.debug("Spell Advancements", {
      advancements,
    });

    return advancements;
  }

  static CONDITION_MAPPING: Record<string, string> = {
    "resistance": "dr",
    "immunity": "di",
    "immune": "di",
    "vulnerability": "dv",
    // "condition": "ci",
  };


  static parseHTMLConditions(description: string) {
    const grants = new Set<string>();
    const choices = new Set<string>();
    const parsedConditions: IBasicAdvancementParseResponse = {
      choices: [],
      grants: [],
      number: 0,
      hint: "",
    };

    const textDescription = AdvancementHelper.stripDescription(description).toLowerCase();

    // quick and dirty damage matches, 90 % of use cases
    const isObviousDamage = textDescription.includes("damage");
    const adjustedText = textDescription.replaceAll(" damage", "");

    if (isObviousDamage) {
      // You have resistance to psychic damage
      // You have resistance to necrotic damage and radiant damage.
      // you gain resistance to lightning and thunder damage
      // You gain immunity to fire damage.
      // you gain immunity to lightning and thunder damage.
      // You also have resistance to psychic damage
      // and you have resistance to poison damage.
      // You have resistance to poison damage and immunity to disease, and you have advantage on saving throws against being paralyzed or poisoned.
      // you gain resistance to bludgeoning, piercing, and slashing damage from nonmagical attacks.
      // the paladin gains resistance to bludgeoning, piercing, and slashing damage from nonmagical weapons.
      // You gain resistance to acid damage and poison damage,
      // You also have resistance to poison damage.
      // You are immune to poison damage and the poisoned condition.
      // You have resistance to acid and poison damage, and you have advantage on saving throws against being poisoned.
      const damageRegexs = [
        /(?:you|the paladin) (?:also have|have|gains*|are) ([^advantage].*) to (.*?)($|\.|and you have advantage|\w+:)/im,
        /(?:you gain) (.*?) to (.*?)($|\.|\w+:)/im,
      ];
      for (const damageRegex of damageRegexs) {
        const damageMatch = adjustedText.match(damageRegex);
        if (damageMatch) {
          const additionalMatches = damageMatch[2]
            .replaceAll(" and ", ",")
            .split(",")
            .map((dmg) => dmg.toLowerCase().replace(" damage", "").trim());
          for (const match of additionalMatches) {
            const conditionKindRaw = damageMatch[1].toLowerCase().trim();
            const conditionKind = conditionKindRaw === "immune" ? "immunity" : conditionKindRaw;
            const damageMapping = DICTIONARY.actor.damageAdjustments.find((a) =>
              a.kind === conditionKind // only match the kind
              && a.type !== 4 // don't include conditions
              && match === a.name.toLowerCase(),
            );

            if (damageMapping) {
              const type = AdvancementHelper.CONDITION_MAPPING[conditionKind];
              const valueData: { value: string | string[] | undefined; midiValues?: string[] } | undefined
                = foundry.utils.hasProperty(damageMapping, "foundryValues")
                  ? foundry.utils.getProperty(damageMapping, "foundryValues") as { value: string | string[]; midiValues?: string[] }
                  : foundry.utils.hasProperty(damageMapping, "foundryValue")
                    ? { value: damageMapping.foundryValue }
                    : undefined;

              if (!valueData) continue;
              const midiValues: string[] = game.modules.get("midi-qol")?.active && valueData.midiValues
                ? valueData.midiValues
                : [];
              const mappingValueArray = midiValues.concat(valueData.value ?? []).map((value) => value.toLowerCase());

              mappingValueArray.forEach((value) => {
                if (type) grants.add(`${type}:${value}`);
                if (type === "di" && value === "poison") {
                  grants.add("ci:poisoned");
                }
              });
            }
          }
        }
      }
    }

    const isImmunity = textDescription.includes("immunity") || textDescription.includes("immune");
    // You have resistance to poison damage and immunity to disease,
    // You are immune to being charmed,
    // you makes you immune to disease.
    // you makes you immune to disease and poison.
    // and you are immune to the poisoned condition.
    // You are immune to poison damage and the poisoned condition.
    // You are immune to disease.
    if (isImmunity) {
      const immuneRegex = /(?:you have|and|you are|makes you|you (?:also )gain) (?:immune|immunity) to (?:the )?(.*?)($|\.|and you have advantage|\w+:)/im;
      const immuneMatch = textDescription.match(immuneRegex);
      if (immuneMatch) {
        let addPoisonDI = false;
        const additionalMatches = immuneMatch[1]
          .replace(" and ", ",")
          .split(",")
          .map((dmg) => {
            const result = dmg.toLowerCase().replace(" condition", "").trim();
            if (dmg === "poison") {
              addPoisonDI = true;
              return "poisoned";
            } else if (dmg === "disease") return "diseased";
            else return result;
          });
        for (const match of additionalMatches) {
          const conditionMapping = DICTIONARY.actor.damageAdjustments.find((a) =>
            a.kind === "immunity" // only match the immunity kind
            && a.type === 4 // dont include damage adjustments
            && match === a.name.toLowerCase(),
          );
          if (conditionMapping) {
            grants.add(`ci:${conditionMapping.foundryValue}`);

            if (addPoisonDI && conditionMapping.foundryValue === "poisoned") grants.add("di:poison");
          }
        }
      }

    }

    // These are special types
    // You have resistance to the damage type associated with your * Ancestry.
    const dragonMatch = textDescription.match(/resistance to the damage type associated with your (\w*) Ancestry/mi);
    if (dragonMatch) {
      parsedConditions.number = 1;
      parsedConditions.hint = textDescription;
      switch (dragonMatch[1].toLowerCase()) {
        case "metallic": {
          ["fire", "lightning", "acid", "cold"].forEach((dr) => {
            if (textDescription.includes(dr)) {
              choices.add(`dr:${dr}`);
            }
          });
          break;
        }
        case "chromatic": {
          ["acid", "lightning", "poison", "fire", "cold"].forEach((dr) => {
            if (textDescription.includes(dr)) {
              choices.add(`dr:${dr}`);
            }
          });
          break;
        }
        case "gem": {
          ["force", "radiant", "psychic", "thunder", "necrotic"].forEach((dr) => {
            if (textDescription.includes(dr)) {
              choices.add(`dr:${dr}`);
            }
          });
          break;
        }
        default: {
          ["acid", "lightning", "poison", "fire", "acid", "cold"].forEach((dr) => {
            if (textDescription.includes(dr)) {
              choices.add(`dr:${dr}`);
            }
          });
          break;
        }
      }
    }

    // You have Resistance to one of the following damage types of your choice: Cold, Necrotic, or Poison.
    if (textDescription.includes("resistance to one of the following damage types of your choice")) {
      parsedConditions.number = 1;
      parsedConditions.hint = textDescription;
      const reg = /resistance to one of the following damage types of your choice: (.*?)(\.|$)/i;
      const match = textDescription.match(reg);
      if (match) {
        const damageTypes = match[1]
          .replace(" or ", ",")
          .replaceAll(",,", ",")
          .split(",")
          .map((dmg) => dmg.toLowerCase().trim());
        for (const dr of damageTypes) {
          choices.add(`dr:${dr}`);
        }
      }
    }

    // You now have resistance to a damage type determined by your patron’s kind:
    if (textDescription.includes("resistance to a damage type determined by your patron’s kind:")) {
      parsedConditions.number = 1;
      parsedConditions.hint = textDescription;
      ["bludgeoning", "thunder", "fire", "cold"].forEach((dr) => {
        if (textDescription.includes(dr)) {
          choices.add(`dr:${dr}`);
        }
      });
    }

    // You have resistance to all damage dealt by other creatures (their attacks, spells, and other effects).
    if (textDescription.includes("resistance to all damage dealt by other creatures")) {
      Object.keys(CONFIG.DND5E.damageTypes).forEach((dr) => {
        grants.add(`dr:${dr}`);
      });
    }

    // NOT IMPLEMENTED: Foundry doesn't support these kind of things they are not really condition resistances etc
    // and you have advantage on saving throws against being poisoned.
    // You and friendly creatures within 10 feet of you have resistance to damage from spells.
    // You have advantage on Intelligence, Wisdom, and Charisma saving throws against spells.
    // You have advantage on saving throws you make to avoid or end the poisoned condition on yourself.
    // You have advantage on saving throws against spells and other magical effects.
    // and you have advantage on saving throws against being paralyzed or poisoned.

    parsedConditions.grants = Array.from(grants);
    parsedConditions.choices = Array.from(choices);
    return parsedConditions;
  }

  // static parseHTMLEquipment(description) {
  //   const parsedEquipment = {
  //     choices: [],
  //     grants: [],
  //     number: 0,
  //   };
  //   const textDescription = AdvancementHelper.stripDescription(description);

  //   // You start with the following equipment, in addition to the equipment granted by your background:
  //   // any two simple weapons of your choice
  //   // a light crossbow and 20 bolts
  //   // your choice of studded leather armor or scale mail
  //   // thieves’ tools and a dungeoneer’s pack

  //   // You start with the following equipment, in addition to the equipment granted by your background:

  //   // (a) a greataxe or (b) any martial melee weapon
  //   // (a) two handaxes or (b) any simple weapon
  //   // An explorer’s pack and four javelins

  //   // parse equipment here

  //   return parsedEquipment;
  // }


  // static getEquipmentAdvancement(parts) {

  // }

  static async getCompendiumSpellUuidsFromNames(names: string[], { use2024Spells = false } = {}): Promise<ICompendiumLookup[]> {
    const spellChoice = utils.getSetting<string>("munching-policy-force-spell-version");
    const spells = await CompendiumHelper.retrieveCompendiumSpellReferences(names, {
      use2024Spells: spellChoice === "FORCE_2024" || use2024Spells,
    });

    return spells;
  }

  static async _getSpellUuidsFromFeatureSpellData(names: string[], spellData: I5eSpellItem[], is2024: boolean): Promise<ISpellUuidLookup[]> {
    const lookupSpellNames = [];
    const uuids: ISpellUuidLookup[] = [];
    for (const spell of names) {
      const spellDataMatch = spellData.find((s) => {
        const spellName = (foundry.utils.getProperty(s, "flags.ddbimporter.originalName") as string) || s.name;
        return spellName.toLowerCase() === spell.toLowerCase() && foundry.utils.hasProperty(s, "_stats.compendiumSource");
      });
      // the find above checks hasProperty("_stats.compendiumSource"); fall back to a
      // compendium lookup if the source is missing or empty rather than storing a bad uuid
      const compendiumSource = spellDataMatch?._stats?.compendiumSource;
      if (spellDataMatch && compendiumSource) {
        const spellName = foundry.utils.getProperty(spellDataMatch, "flags.ddbimporter.originalName") as string || spellDataMatch.name;
        uuids.push({
          name: spellName,
          uuid: compendiumSource,
          level: spellDataMatch.system?.level,
        });
      } else {
        lookupSpellNames.push(spell);
      }
    }
    if (lookupSpellNames.length > 0) {
      const remainingUuids = await AdvancementHelper.getCompendiumSpellUuidsFromNames(lookupSpellNames, { use2024Spells: is2024 });
      uuids.push(...remainingUuids.map((s) => {
        const level = foundry.utils.getProperty(s, "system.level");
        return {
          name: s.name,
          uuid: s.uuid,
          level: typeof level === "number" ? level : undefined,
        };
      }));
    }
    return uuids;
  }

  static async getCantripChoiceAdvancement({
    choices = [], abilities = [], hint = "", name, spellListChoice = null, spellLinks,
    is2024 = false, choiceLevel = 0, count = 1, allowReplacements = false, spellData = [],
  }: IAdvancementGetterCantripChoiceAdvancement) {
    if (choices.length === 0 && !spellListChoice) return undefined;
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemChoiceAdvancement);
    const uuids = await AdvancementHelper._getSpellUuidsFromFeatureSpellData(choices, spellData, is2024);

    spellLinks.push({
      type: "choice",
      advancementId: advancement._id,
      choices,
      uuids,
      level: 0,
    });

    const levelChoices: Record<string, I5eAdvItemChoiceLevelConfig> = {
      [choiceLevel]: {
        count,
        replacement: false,
      },
    };

    // replacement is offered at the levels above the choice, never at the choice level itself
    if (allowReplacements) {
      for (const level of utils.arrayRange(20, 1, 1)) {
        if (parseInt(String(level)) <= parseInt(String(choiceLevel))) continue;
        foundry.utils.setProperty(levelChoices, `${level}.replacement`, true);
      }
    }

    const update: I5eAdvancementItemChoice = {
      name: name,
      hint,
      configuration: {
        allowDrops: true,
        pool: uuids.map((s) => {
          return { uuid: s.uuid };
        }),
        choices: levelChoices,
        restriction: {
          level: "0",
          type: "spell",
          list: spellListChoice ? [`class:${spellListChoice}`] : [],
        },
        type: "spell",
        // dnd5e 6 replaced `preparation` with method + prepared; a chosen cantrip is a prepared spell
        spell: {
          ability: abilities,
          method: "spell",
          prepared: CONFIG.DND5E.spellPreparationStates.always.value,
          uses: {
            max: "",
            per: "",
            requireSlot: false,
          },
        },
      },
    };

    advancement.updateSource(update as any);
    if (uuids.length > 0 || spellListChoice) return advancement;

    return undefined;
  }

  static async getSpellChoiceAdvancement({
    spellChoice, abilities = [], hint = "", name, spellLinks, method = "innate",
    requireSlot = false, prepared = CONFIG.DND5E.spellPreparationStates.always.value,
    level, choiceLevel = 0, choices = [], is2024, allowReplacements = false, count = 1, spellData = [],
  }: IAdvancementGetterSpellChoiceAdvancement) {
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemChoiceAdvancement);
    const spellListChoice = spellChoice.spellList || null;

    const uuids = await AdvancementHelper._getSpellUuidsFromFeatureSpellData(choices, spellData, is2024);

    spellLinks.push({
      type: "choice",
      advancementId: advancement._id,
      choices: spellChoice,
      level: level ?? spellChoice.level,
    });

    const levelChoices: Record<string, I5eAdvItemChoiceLevelConfig> = {
      [choiceLevel]: {
        count,
        replacement: false,
      },
    };

    // replacement is offered at the levels above the choice, never at the choice level itself
    if (allowReplacements) {
      for (const level of utils.arrayRange(20, 1, 1)) {
        if (parseInt(String(level)) <= parseInt(String(choiceLevel))) continue;
        foundry.utils.setProperty(levelChoices, `${level}.replacement`, true);
      }
    }

    const schools = spellChoice.schools ?? [];
    // the choice describes itself; "Choose a level 1 spell from the Divination or Enchantment school"
    // is also the only school restriction dnd5e before 6.0 can show
    const schoolNames = schools
      .map((id) => DICTIONARY.spell.schools.find((school) => school.id === id)?.name ?? id)
      .map((school) => utils.capitalize(school));
    const choiceHint = schools.length > 0
      ? `Choose ${count === 1 ? "a" : count} level ${spellChoice.level} ${count === 1 ? "spell" : "spells"} from the ${
        new Intl.ListFormat("en", { type: "disjunction" }).format(schoolNames)} school.`
      : spellListChoice
        ? `Choose a level ${spellChoice.level} spell from the ${utils.capitalize(spellListChoice)} spell list.`
        : "";

    const update: I5eAdvancementItemChoice = {
      name: name,
      // the level the feature offers the choice at; the spell's own level is the restriction below
      level: level ? parseInt(String(level)) : parseInt(String(choiceLevel)),
      configuration: {
        allowDrops: true,
        pool: uuids.map((s) => {
          return { uuid: s.uuid };
        }),
        choices: levelChoices,
        restriction: {
          level: parseInt(String(spellChoice.level)),
          type: "spell",
          list: spellListChoice ? [`class:${spellListChoice}`] : [],
          school: schools,
        },
        type: "spell",
        spell: {
          ability: abilities,
          method,
          prepared,
          uses: spellChoice.amount
            ? {
              max: spellChoice.amount === "" ? "" : spellChoice.amount,
              per: spellChoice.amount === "" ? "" : "lr",
              requireSlot,
            }
            : {
              max: "",
              per: "",
              requireSlot,
            },
        },
      },
      hint: choiceHint !== "" ? choiceHint : hint,
    };
    advancement.updateSource(update as any);

    return advancement;
  }

  static async getCantripGrantAdvancement({
    choices = [], abilities = [], hint = "", name, spellLinks, is2024 = false, spellData = [], level = 1,
  }: IAdvancementGetterCantripGrantAdvancement) {
    if (choices.length === 0) return undefined;
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemGrantAdvancement);
    const uuids = await AdvancementHelper._getSpellUuidsFromFeatureSpellData(choices, spellData, is2024);

    spellLinks.push({
      type: "grant",
      advancementId: advancement._id,
      choices,
      uuids,
      level,
    });

    const update: I5eAdvancementItemGrant = {
      name: name,
      level,
      configuration: {
        items: uuids.map((s) => {
          return {
            uuid: s.uuid,
            optional: false,
          };
        }),
        type: "spell",
        spell: {
          ability: abilities,
          method: "spell",
          prepared: CONFIG.DND5E.spellPreparationStates.always.value,
          uses: {
            max: "",
            per: "",
            requireSlot: false,
          },
        },
      },
      hint,
    };

    advancement.updateSource(update as any);
    if (uuids.length > 0) return advancement;

    return undefined;
  }

  static async getSpellGrantAdvancement({
    spellGrants, abilities = [], hint = "", name, spellLinks, method = "innate",
    requireSlot = false, prepared = CONFIG.DND5E.spellPreparationStates.always.value,
    level, is2024, forceNoAmount = false, spellData = [],
  }: IAdvancementGetterSpellGrantAdvancement) {
    const spellGrant = spellGrants[0];
    const uuids = await AdvancementHelper._getSpellUuidsFromFeatureSpellData(spellGrants.map((g) => g.name), spellData, is2024);

    if (uuids.length === 0) return null;
    const advancement = AdvancementHelper.createAdvancement(game.dnd5e.documents.advancement.ItemGrantAdvancement);
    // 0 is a real level here (a feat's grant applies whenever the feat is taken)
    const grantLevel = level !== undefined && level !== null && level !== "" ? level : spellGrant.level;
    // a cantrip is never cast with a spell slot
    const slotRequired = requireSlot && !uuids.every((spell) => spell.level === 0);

    spellLinks.push({
      type: "grant",
      advancementId: advancement._id,
      choices: spellGrants,
      uuids,
      level: grantLevel,
    });

    const update: I5eAdvancementItemGrant = {
      name: name,
      level: parseInt(String(grantLevel)),
      configuration: {
        items: uuids.map((s) => {
          return {
            uuid: s.uuid,
            optional: false,
          };
        }),
        type: "spell",
        spell: {
          ability: abilities,
          method,
          prepared,
          uses: spellGrant.amount && !forceNoAmount
            ? {
              max: spellGrant.amount,
              per: spellGrant.period ?? "lr",
              requireSlot: slotRequired,
            }
            : {
              max: "",
              per: "",
              requireSlot: slotRequired,
            },
        },
      },
      hint,
    };
    advancement.updateSource(update as any);

    return advancement;
  }


  /**
   * The option texts of a choice feature that is emitted beside its option documents, or null for any other
   * feature. Such a parent keeps DDB's full description, which describes every option, chosen or not
   * (Adventurer's Talents: "Ranger. You always have the Hunter's Mark spell prepared"), so a spell an option
   * names is that option's to grant, not the parent's. The options are DDB's choice definitions, every
   * option whether picked or not, and the option documents' own texts, which also cover features whose
   * options DDB lists apart from its choices (Boiling Power). A lone option merged into its parent carries
   * the choice on the parent and is left alone.
   */
  static #choiceOptionTexts(ddbParser: CharacterFeatureFactory, feature: T5eFeatureMixinDataTypes, type: TGrantedSpellTypeOrigins): string[] | null {
    const flags = feature.flags.ddbimporter;
    if (!flags?.isChoiceFeature || flags.isChoice || flags.dndbeyond?.choice || !flags.id) return null;
    const optionDocuments = ddbParser.processed.features.filter((doc) =>
      doc.flags.ddbimporter?.isChoice && doc.flags.ddbimporter.id === flags.id);
    if (optionDocuments.length === 0) return null;
    const options = DDBDataUtils.getChoices({
      ddb: ddbParser.ddbData,
      type,
      feat: { id: flags.id } as TDDBFeatureMixinDefinitions,
      selectionOnly: false,
    });
    const texts = [
      ...options.map((option) => option.description ?? ""),
      // an option document's initial description is its option's text alone
      ...optionDocuments.map((doc) => doc.flags.ddbimporter?.initialFeature?.value ?? ""),
    ]
      .map((text) => utils.nameString(AdvancementHelper.spellParseText(text)).toLowerCase())
      .filter((text) => text !== "");
    return texts.length > 0 ? texts : null;
  }

  /**
   * Whether the feature is a lineage trait carrying its own choice (Elven Lineage) whose options were
   * built as documents of their own: those options grant the lineage's spells, so the trait does not.
   * A trait whose pick is only a spellcasting ability builds none and grants its table row itself.
   */
  static #hasLineageOptionDocuments(ddbParser: CharacterFeatureFactory, feature: T5eFeatureMixinDataTypes): boolean {
    const flags = feature.flags.ddbimporter;
    if (!flags?.id || flags.dndbeyond?.choice) return false;
    return ddbParser.processed.features.some((doc) =>
      doc !== feature
      && doc.flags.ddbimporter?.id === flags.id
      && SpeciesLineage.isOptionDocument(doc));
  }

  /** Lower-cased name of a compendium document from its (already indexed) uuid, or null. */
  static #compendiumName(uuid: string): string | null {
    try {
      const doc = fromUuidSync(uuid, { strict: false }) as { name?: string } | null;
      return doc?.name ? utils.nameString(doc.name).toLowerCase() : null;
    } catch {
      return null;
    }
  }

  static async addSpellAdvancement({
    ddbParser, feature, type, addToAdvancements = true, advancementsOnlyForLimitedUses = false,
  }: { ddbParser: CharacterFeatureFactory; feature: T5eFeatureMixinDataTypes; type: TGrantedSpellTypeOrigins; addToAdvancements?: boolean; advancementsOnlyForLimitedUses?: boolean },
  ) {
    // console.warn(`Spell advancment check for ${feature.name}`, {
    //   feature,
    //   type,
    //   ddbParser,
    //   addToAdvancements,
    //   advancementsOnlyForLimitedUses,
    // })
    if (!("advancement" in feature.system)) return;
    if (!("activities" in feature.system)) return;
    const advancements = [];

    // a lineage trait that carries its choice grants nothing itself: each built option grants its
    // own row of the table (an option is matched by its DDB label, not the species name)
    const choice = feature.flags.ddbimporter?.dndbeyond?.choice;
    const lineageLabel = type === "race" && choice?.label && SpeciesLineage.isOptionDocument(feature)
      ? choice.label
      : null;
    if (type === "race" && !lineageLabel && AdvancementHelper.#hasLineageOptionDocuments(ddbParser, feature)) return;

    const htmlData = type === "race"
      ? AdvancementHelper.getHTMLDataForSpellAdvancements(
        feature.system.description.value,
        lineageLabel ?? ddbParser.ddbCharacter?._ddbRace.fullName,
        { lineageTable: Boolean(lineageLabel) },
      )
      : AdvancementHelper.parseHTMLSpellAdvancementDataForTraits(feature.system.description.value);

    const optionTexts = AdvancementHelper.#choiceOptionTexts(ddbParser, feature, type);
    if (optionTexts) {
      const namedByOption = (name: string) => {
        const pattern = new RegExp(`\\b${utils.escapeRegExp(utils.nameString(name).toLowerCase())}\\b`);
        return optionTexts.some((text) => pattern.test(text));
      };
      htmlData.spellGrants = htmlData.spellGrants.filter((grant) => !namedByOption(grant.name));
      htmlData.cantripGrants = htmlData.cantripGrants.filter((name) => !namedByOption(name));
    }

    const abilityData = AdvancementHelper.parseHTMLSpellCastingAbilities(feature.system.description.value);
    const name = feature.name.toLowerCase().includes("spell")
      ? feature.name
      : `${feature.name} (Spells)`;
    const cantripName = feature.name.toLowerCase().includes("cantrip")
      ? feature.name
      : `${feature.name} (Cantrips)`;

    const hint = htmlData.hint !== "" ? htmlData.hint : abilityData.hint;
    const spellChoice = utils.getSetting<string>("munching-policy-force-spell-version");
    const use2024Spells = spellChoice === "FORCE_2024" || feature.system.source.rules === "2024";

    const spellData = ddbParser.ddbCharacter._spellParser._granted[type]
      .filter((s) =>
        s.flags.ddbimporter?.dndbeyond?.lookupName === (foundry.utils.getProperty(feature, "flags.ddbimporter.originalName") ?? feature.name)
        && s.flags.ddbimporter?.dndbeyond?.lookup?.startsWith(type),
      );

    logger.debug(`Spell Advancement Data from ${feature.name}`, {
      htmlData,
      ddbParser,
      feature,
      abilityData,
      name,
      hint,
      type,
      spellData,
    });

    const parsedCount = parseInt(String(htmlData.spellListCantripChoiceNum));
    const cantripChoiceAdvancement = await AdvancementHelper.getCantripChoiceAdvancement({
      choices: htmlData.cantripChoices,
      abilities: abilityData.abilities,
      hint,
      name: cantripName,
      spellListChoice: htmlData.spellListCantripChoice,
      spellLinks: ddbParser.spellLinks,
      is2024: use2024Spells,
      count: Number.isInteger(parsedCount) ? parsedCount : 1,
      allowReplacements: htmlData.spellListChoiceReplace,
      spellData,
    });
    if (cantripChoiceAdvancement) {
      advancements.push(cantripChoiceAdvancement);
    }

    // a feat can be taken at any character level, so its grants apply whenever it is added (level 0, as the
    // official modules build them); level 1 is the parser's default, a later level is a gate the text names
    // ("when you reach character level 3"), which stays. A class feature's grants run at the class level,
    // so they start no earlier than the level the class gains the feature (Paladin's Smite at 2).
    const featureLevel = type === "class"
      ? Number(foundry.utils.getProperty(feature, "flags.ddbimporter.dndbeyond.requiredLevel")) || 0
      : 0;
    const grantLevel = (level: number) => (type === "feat" && level <= 1 ? 0 : Math.max(level, featureLevel));

    const cantripGrantAdvancement = await AdvancementHelper.getCantripGrantAdvancement({
      choices: htmlData.cantripGrants,
      abilities: abilityData.abilities,
      hint,
      name: cantripName,
      spellLinks: ddbParser.spellLinks,
      is2024: use2024Spells,
      spellData,
      level: grantLevel(1),
    });
    if (cantripGrantAdvancement) {
      advancements.push(cantripGrantAdvancement);
    }

    // spells carried by an advancement are innate unless the text also lets you cast them with your
    // spell slots (2024 lineages, Monsters of the Multiverse, Fey Touched, 2014 Telepathic's "If you have
    // spell slots of 2nd level or higher, you can cast this spell with them"); Infernal Legacy does not
    const advancementSpellMethod = (/(?:using|with) any spell slots|(?:spell )?slots you have\b|\bif you have spell slots\b|\bnormally using spell slots\b/i)
      .test(AdvancementHelper.stripDescription(feature.system.description.value))
      ? "spell"
      : "innate";
    // a feat that also lets you choose a spell follows the official shape (Fey Touched): the granted
    // spell carries its free cast on the advancement like the chosen one, with no cast activity
    const usesOnAdvancement = advancementsOnlyForLimitedUses || (type === "feat" && htmlData.spellChoices.length > 0);

    const isItemConsume = !foundry.utils.hasProperty(feature, "system.uses.max")
      || feature.system.uses.max === ""
      || String(feature.system.uses.max) === "0";

    for (const spellGrant of htmlData.spellGrants) {
      const spellGrantAdvancement = await AdvancementHelper.getSpellGrantAdvancement({
        spellGrants: [spellGrant],
        abilities: abilityData.abilities,
        hint,
        name,
        spellLinks: ddbParser.spellLinks,
        is2024: use2024Spells,
        level: grantLevel(spellGrant.level),
        // a slot is only required when the text gives no other way to cast it: a free, at will, innate or
        // sorcery point cast does not need one, whether its uses sit on the grant or on a cast activity
        requireSlot: spellGrant.slotCast === true,
        // no cast activity is built when the uses live on the advancement (species, choice feats), so
        // the free or unlimited casts are carried by the granted spell instead
        forceNoAmount: !usesOnAdvancement,
        method: usesOnAdvancement ? advancementSpellMethod : "spell",
        spellData,
      });
      if (spellGrantAdvancement) {
        advancements.push(spellGrantAdvancement);
        // a cast the feature already carries (usually an enricher's) provides the spell, so it is recorded
        // as granted and not also put on the sheet on its own
        const markCastGranted = () => {
          if (!usesOnAdvancement) ddbParser.spellsGranted[type].push({ feature: feature.name, spells: [spellGrant.name], use2024Spells });
        };
        if (Object.values(feature.system.activities).some((a) => a.name === spellGrant.name && a.type === "cast")) {
          markCastGranted();
          continue;
        }

        const spellIndex = await AdvancementHelper._getSpellUuidsFromFeatureSpellData([spellGrant.name], spellData, use2024Spells);
        if (!spellIndex || spellIndex.length === 0) {
          logger.warn(`No compendium spell found for ${spellGrant.name}, cannot build spell activity for feature ${feature.name}, adding spell directly`);
          continue;
        }

        const uuid = spellIndex[0].uuid;

        // an enricher's cast can resolve the other ruleset's copy of the spell (a 2014 Disguise Self beside
        // the grant's 2024 one), so a cast of the same spell name counts too
        const grantName = utils.nameString(spellIndex[0].name).toLowerCase();
        if (Object.values(feature.system.activities).some((a) => a.type === "cast" && a.spell?.uuid
          && (a.spell.uuid === uuid || AdvancementHelper.#compendiumName(a.spell.uuid) === grantName))) {
          logger.debug(`Spell activity for ${spellGrant.name} already exists on feature ${feature.name}, skipping`);
          markCastGranted();
          continue;
        }

        const activity = new DDBBasicActivity({
          id: DDBDataUtils.grantedCastActivityId(spellGrant.name, feature.name),
          type: "cast",
          foundryFeature: feature,
        });

        // on a character import DDB's copy of the spell carries the ability chosen for the feat; a cast without one
        // falls back to the class's ability (a Wisdom Telepathic on a wizard would cast with Int)
        const ddbAbility = spellData.find((s) => (
          (foundry.utils.getProperty(s, "flags.ddbimporter.originalName") as string | undefined) || s.name
        ).toLowerCase() === spellGrant.name.toLowerCase())?.system.ability;
        const spellOverride: I5eActivitySpell = {
          uuid,
          properties: abilityData.properties ?? [],
          spellbook: true,
          ...(ddbAbility ? { ability: ddbAbility } : {}),
        };

        // a cantrip is always at will, and a sorcery point cast is paid for rather than counted
        const isCantrip = spellIndex[0].level === 0;
        const sorceryPoints = spellGrant.sorceryPoints;
        const limited = !isCantrip && sorceryPoints === undefined && !!spellGrant.amount;
        const featureUses = limited && spellGrant.featureUses === true;
        const additionalTargets: I5eConsumptionTarget[] = sorceryPoints === undefined
          ? []
          : [{
            type: "itemUses",
            // resolved to the actor's Sorcery Points item by the replaceActivityUses linking pass
            target: "Sorcery Points",
            value: String(sorceryPoints),
            scaling: { mode: "", formula: "" },
          }];

        activity.build({
          generateSpell: true,
          generateConsumption: true,
          consumeActivity: limited && !featureUses && !isItemConsume,
          consumeItem: limited && (featureUses || isItemConsume),
          additionalTargets,
          spellOverride,
        });
        if (sorceryPoints !== undefined) {
          foundry.utils.setProperty(feature, "flags.ddbimporter.replaceActivityUses", true);
        }

        if (limited) {
          const uses: I5eSystemLimitedUses = {
            spent: 0,
            max: spellGrant.amount,
            recovery: spellGrant.shortRestRecovery
              ? [
                { period: "sr", type: "formula", formula: spellGrant.shortRestRecovery },
                { period: "lr", type: "recoverAll" },
              ]
              : [{ period: spellGrant.period ?? "lr", type: "recoverAll" }],
          };
          // a feature that already counts its own uses (The Third Eye) keeps them; the cast spends one
          if (isItemConsume) {
            feature.system.uses = uses;
          } else if (!featureUses) {
            activity.data.uses = uses;
          }
        }
        if (usesOnAdvancement) {
          logger.debug(`Not adding spell activity for ${spellGrant.name} to feature ${feature.name} as advancementOnlyForLimitedUses is true`);
        } else if (activity.data._id) {
          // DDBBasicActivity always assigns data._id in its constructor
          feature.system.activities[activity.data._id] = activity.data as I5eActivity;
          ddbParser.spellsGranted[type].push({ feature: feature.name, spells: [spellGrant.name], use2024Spells });
          logger.debug(`Added spell activity for ${spellGrant.name} to feature ${feature.name}`);
        }

      }
    }

    for (const spellChoice of htmlData.spellChoices) {
      const spellChoiceAdvancement = await AdvancementHelper.getSpellChoiceAdvancement({
        spellChoice,
        count: spellChoice.count ?? 1,
        abilities: abilityData.abilities,
        hint,
        name,
        spellLinks: ddbParser.spellLinks,
        is2024: use2024Spells,
        allowReplacements: htmlData.spellListChoiceReplace,
        method: advancementSpellMethod,
        spellData,
      });
      if (spellChoiceAdvancement) {
        advancements.push(spellChoiceAdvancement);
      }
    }

    logger.debug("Spell Advancements", {
      advancements,
      feature,
    });

    if (addToAdvancements && feature.system.advancement) {
      const featureAdvancements = feature.system.advancement;
      advancements.forEach((advancement) => {
        const a = advancement.toObject();
        if (!a._id) {
          logger.warn(`Spell advancement for feature ${feature.name} is missing an id, skipping`, { feature, advancement });
          return;
        }
        featureAdvancements[a._id] = a as unknown as I5eAdvancement;
      });
    }

    return advancements;
  }

}
