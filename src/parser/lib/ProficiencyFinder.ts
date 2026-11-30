import { DICTIONARY } from "../../config/_module";
import DDBSources from "../../lib/DDBSources";
import logger from "../../lib/Logger";
import SystemHelpers from "../../lib/SystemHelpers";
import utils from "../../lib/Utils";
import DDBModifiers from "./DDBModifiers";
import { weaponMaterialVariant } from "./WeaponMastery";

interface IProficiencyBasic {
  name: string;
}

const CUSTOM_PROFICIENCY_CONFIG_KEYS = {
  Armor: "armor",
  Tools: "tools",
  Weapons: "weapons",
  Languages: "languages",
} as const satisfies Record<string, keyof IDDBConfig>;

type TCustomProficiencyType = keyof typeof CUSTOM_PROFICIENCY_CONFIG_KEYS;

export default class ProficiencyFinder {

  ddb: IDDBData | null;
  excludeCustom: boolean;
  // Populated by getToolProficiencies with any tool that dnd5e has no key for
  customTools: ICustomToolDefinition[];

  constructor({ ddb = null, excludeCustom = false }:{
    ddb?: IDDBData | null;
    excludeCustom?: boolean;
  } = {}) {
    this.ddb = ddb;
    this.excludeCustom = excludeCustom;
    this.customTools = [];
  }

  isHalfProficiencyRoundedUp(ability: T5eAbility, modifiers: IModifiersMod[] | null = null) {
    const longAbility = DICTIONARY.actor.abilities
      .filter((a) => ability === a.value)
      .map((a) => a.long)[0];

    const roundUp = (modifiers)
      ? DDBModifiers.filterModifiersOld(modifiers, "half-proficiency-round-up", `${longAbility}-ability-checks`)
      : this.ddb
        ? DDBModifiers.filterBaseModifiers(this.ddb, "half-proficiency-round-up", { subType: `${longAbility}-ability-checks`, includeExcludedEffects: true })
        : [];
    return Array.isArray(roundUp) && roundUp.length;
  }

  getCustomProficiencies(type: TCustomProficiencyType) {
    if (!this.ddb?.character) return [];
    if (this.excludeCustom) return [];
    const profGroup = CONFIG.DDB.proficiencyGroups.find((group) => group.label == type);
    if (!profGroup) {
      logger.warn(`getCustomProficiencies: unknown proficiency group ${type}`);
      return [];
    }
    const profCharacterValues = this.ddb.character.characterValues.filter(
      (value) =>
        profGroup.customAdjustments.includes(parseInt(`${value.typeId}`))
        && profGroup.entityTypeIds.includes(parseInt(`${value.valueTypeId}`))
        && value.value == 3,
    );
    const configProfs: IDDBConfigIdName[] = CONFIG.DDB[CUSTOM_PROFICIENCY_CONFIG_KEYS[type]];
    const customProfs = configProfs
      .filter((prof) => profCharacterValues.some((value) => parseInt(`${value.valueId}`) == prof.id))
      .map((prof) => prof.name);

    return customProfs;
  }

  getArmorProficiencies(proficiencyArray: IProficiencyBasic[]): I5eBaseProficiency {
    const values = new Set<string>();
    const custom: string[] = [];

    // lookup the characters's proficiencies in the DICT
    const allProficiencies = DICTIONARY.actor.proficiencies.filter((prof) =>
      prof.type === "Armor" && foundry.utils.hasProperty(prof, "foundryValue"),
    );

    const processArmorProficiency = (prof: IProficiencyBasic) => {
      if (prof.name === "Light Armor") values.add("lgt");
      else if (prof.name === "Medium Armor") values.add("med");
      else if (prof.name === "Heavy Armor") values.add("hvy");
      else if (prof.name === "Shields") values.add("shl");
      else {
        const entry = allProficiencies.find((p) => p.name === prof.name);
        // the hasProperty filter above guarantees foundryValue is present
        if (entry && entry.foundryValue !== undefined) values.add(entry.foundryValue);
      }
    };
    proficiencyArray.forEach((prof) => {
      processArmorProficiency(prof);
    });

    // load custom proficiencies in characterValues
    const customProfs = this.getCustomProficiencies("Armor");
    customProfs.forEach((prof) => {
      processArmorProficiency({ name: prof });
    });

    const result: I5eBaseProficiency = {
      value: [...values],
      custom: [...new Set(custom)].join(";"),
    };

    return result;
  }

  /**
   * Whether a tool key is in CONFIG.DND5E.tools because the system or another module put it
   * there, rather than the importer's own custom tool registration (whose ids are "ddbi" placeholders).
   * @param {string} key tool key
   * @returns {boolean} true when the key belongs to someone else
   */
  static #isForeignToolKey(key: string): boolean {
    const entry = (CONFIG.DND5E.tools as Record<string, { id?: string } | undefined>)?.[key];
    if (!entry) return false;
    return !String(entry.id ?? "").startsWith("ddbi");
  }

  /**
   * Whether the character is built on the 2014 rules, read from its starting class, for rules that
   * changed in 2024 such as each tool's ability. Undefined without a character (a compendium item),
   * which leaves the choice to the world's rules version.
   */
  get #is2014Character(): boolean | undefined {
    const classes = this.ddb?.character?.classes ?? [];
    const klass = classes.find((cls) => cls.isStartingClass) ?? classes[0];
    const homebrew = DDBSources.homebrewIs2014(klass?.definition);
    if (homebrew !== null) return homebrew;
    const sources = klass?.definition?.sources ?? [];
    if (sources.length === 0) return undefined;
    return sources.every((source) => DDBSources.is2014Source(source));
  }

  getToolProficiencies(proficiencyArray: IProficiencyBasic[]): Record<string, I5eToolProficiency> {
    const results: Record<string, I5eToolProficiency> = {};

    // lookup the characters's proficiencies in the DICT
    const allToolProficiencies = DICTIONARY.actor.proficiencies
      .filter((prof) => prof.type === "Tool");

    const mods = this.ddb
      ? DDBModifiers.getAllModifiers(this.ddb, { includeExcludedEffects: true })
      : [];

    // tools dnd5e has no key for (exotic instruments, free-text entries) only exist on the actor
    // when the setting allows registering them into CONFIG.DND5E; otherwise the sheet cannot show them
    const includeCustomTools = Boolean(utils.getSetting<boolean>("add-ddb-tools"));

    const toolExpertise = this.ddb
      ? this.ddb.character.classes.some((cls) =>
        cls.classFeatures.some((feature) => feature.definition.name === "Tool Expertise" && cls.level >= feature.definition.requiredLevel),
      )
        ? 2
        : 1
      : 1;

    const processToolProficiency = (prof: { name: string; customExpertise?: boolean; customProficiency?: boolean }) => {
      const profMatch = allToolProficiencies.find((allProf) => allProf.name === prof.name);
      if (profMatch) {
        const modifiers = mods
          .filter((modifier) => modifier.friendlySubtypeName === profMatch.name)
          .map((mod) => mod.type);

        const is2014 = this.#is2014Character;
        const defaultAbility: T5eAbility = utils.getToolAbility(profMatch, is2014 === undefined ? {} : { is2014 });

        const halfProficiency = this.ddb
          ? DDBModifiers.getChosenClassModifiers(this.ddb).find(
            (modifier) =>
              // Jack of All trades/half-rounded down
              (modifier.type === "half-proficiency" && modifier.subType === "ability-checks")
              // e.g. champion for specific ability checks
              || this.isHalfProficiencyRoundedUp(defaultAbility),
          ) !== undefined
            ? 0.5
            : 0
          : 0;

        const proficient = modifiers.includes("expertise") || prof.customExpertise
          ? 2
          : modifiers.includes("proficiency") || prof.customProficiency
            ? toolExpertise
            : halfProficiency;

        const key = utils.getToolKey(profMatch);
        const ability = defaultAbility;

        // A tool dnd5e has no base item for exists only as a custom tool, so without custom tools
        // it is dropped, unless another module already registers that key (Heroes of Faerun adds
        // bandore, cittern and yarting). A standard tool the importer gives its own key (toolKey)
        // is registered as a custom tool too when custom tools are wanted, so that key resolves;
        // otherwise it is a plain dnd5e tool and needs no registration.
        const isCustomOnly = !profMatch.baseTool && !ProficiencyFinder.#isForeignToolKey(key);
        if (isCustomOnly && !includeCustomTools) return;
        if (isCustomOnly || (includeCustomTools && profMatch.toolKey)) {
          this.#addCustomTool({ key, name: profMatch.name, ability, toolType: (profMatch.toolType ?? "") as TToolType });
        }

        results[key] = {
          value: Math.max(results[key]?.value ?? 0, proficient),
          ability,
          roll: {
            bonus: "",
          },
        };
      }
    };

    proficiencyArray.forEach((prof) => {
      processToolProficiency(prof);
    });

    if (this.ddb) {
      // load custom proficiencies in characterValues
      const customProfs = this.getCustomProficiencies("Tools");
      customProfs.forEach((prof) => {
        processToolProficiency({ name: prof, customProficiency: true });
      });

      // free text tool proficiencies the user typed into DDB. These have no dictionary
      // entry, so they are keyed off their name and registered into CONFIG.DND5E.tools.
      if (!this.excludeCustom && includeCustomTools) {
        this.ddb.character.customProficiencies.forEach((proficiency) => {
          // type 2 is TOOL, 1 is SKILL, 3 is LANGUAGE
          if (proficiency.type !== 2) return;
          const result = this.#buildFreeTextTool(proficiency);
          if (result) results[result.key] = result.tool;
        });
      }
    }

    return results;
  }

  #addCustomTool(tool: ICustomToolDefinition) {
    if (this.customTools.some((t) => t.key === tool.key)) return;
    this.customTools.push(tool);
  }

  /**
   * Build a system.tools entry for a free text D&D Beyond tool proficiency. dnd5e has no
   * key for these, so one is generated and recorded on this.customTools for registration.
   */
  #buildFreeTextTool(proficiency: IDDBCustomProficiency): { key: string; tool: I5eToolProficiency } | null {
    const name = utils.nameString(proficiency.name);
    if (!name) return null;

    const key = utils.getToolKey({ name });
    const ability = (DICTIONARY.actor.abilities.find((a) => a.id == proficiency.statId)?.value ?? "int") as T5eAbility;

    const proficiencyEntry = DICTIONARY.actor.customSkillProficiencies
      .find((entry) => entry.value === proficiency.proficiencyLevel);
    if (!proficiencyEntry) {
      logger.warn(`No proficiency mapping for custom tool level ${proficiency.proficiencyLevel}`, { proficiency });
      return null;
    }

    const miscBonus = proficiency.miscBonus && proficiency.miscBonus !== 0
      ? `+ ${proficiency.miscBonus}`
      : "";
    const magicBonus = proficiency.magicBonus && proficiency.magicBonus !== 0
      ? ` + ${proficiency.magicBonus}`
      : "";
    const checkBonus = (miscBonus + magicBonus).trim();

    const description = utils.nameString(proficiency.notes ?? proficiency.description ?? "");

    this.#addCustomTool({ key, name, ability, toolType: "", description });

    return {
      key,
      tool: {
        value: proficiencyEntry.proficient,
        ability,
        roll: {
          bonus: parseInt(checkBonus) === 0 ? "" : checkBonus,
        },
      },
    };
  }

  getWeaponProficiencies(proficiencyArray: IProficiencyBasic[], masteriesArray: any[] = []): I5eWeaponProf {
    const values = new Set<string>();
    const custom: string[] = [];
    const masteries: string[] = [];

    // lookup the characters's proficiencies in the DICT
    const allProficiencies = DICTIONARY.actor.proficiencies.filter((prof) => prof.type === "Weapon");

    const processWeaponProficiency = (prof: IProficiencyBasic) => {
      const variant = weaponMaterialVariant(prof.name);
      if (variant) {
        values.add(variant.key);
      } else if (prof.name === "Simple Weapons") {
        values.add("sim");
      } else if (prof.name === "Martial Weapons") {
        values.add("mar");
      } else if (prof.name === "Advanced Weapons") {
        values.add("adv");
      } else {
        const systemWeaponIds = CONFIG.DND5E.weaponIds;
        const dnd5eNameArray = prof.name.toLowerCase().split(",");
        const dnd5eName = dnd5eNameArray.length === 2
          ? `${dnd5eNameArray[1].trim()}${dnd5eNameArray[0].trim()}`.replaceAll(" ", "")
          : prof.name.toLowerCase().replaceAll(" ", "");
        if (systemWeaponIds && dnd5eName in systemWeaponIds) {
          values.add(dnd5eName);
        } else if (allProficiencies.some((p) => p.name === prof.name) && !custom.includes(prof.name)) {
          custom.push(prof.name);
        }
      }
    };

    proficiencyArray.forEach((prof) => {
      processWeaponProficiency(prof);
    });

    masteries.push(...masteriesArray.map((m) => m.dnd5eName));

    if (this.ddb) {
      // load custom proficiencies in characterValues
      const customProfs = this.getCustomProficiencies("Weapons");
      customProfs.forEach((prof) => {
        processWeaponProficiency({ name: prof });
      });
    }

    return {
      mastery: {
        bonus: [],
        value: Array.from(masteries),
      },
      value: Array.from(values),
      custom: [...new Set(custom)].join("; "),
    };
  }

  /**
   * Attempts to map a language to a valid DND5E language key.
   * @param {object} [options] options object
   * @param {string} [options.name] name of language to match
   * @param {string} [options.key] key of language to match
   * @returns {string|null} key of matched language, or null if no match
   */
  static getMappedLanguage({ name = null, key = null }: { name?: string | null; key?: string | null }): string | null {

    // Quick name Match
    if (name) {
      const dictMatch = DICTIONARY.actor.languages.find((lang) => lang.name === name);
      if (dictMatch) return dictMatch.value;
    }

    // rare ddb matches
    const ddbLanguageChildren = CONFIG.DND5E.languages.ddb?.children;
    if (ddbLanguageChildren) {
      if (key && ddbLanguageChildren[key]) return key;
      if (name) {
        const simpleNameKey = utils.normalizeString(name);
        if (ddbLanguageChildren[simpleNameKey]) return simpleNameKey;

        // final fallback, does the key not match the generated key, check name match
        for (const [k, v] of Object.entries(ddbLanguageChildren)) {
          if (utils.isString(v) && utils.nameString(v) === utils.nameString(name)) return k;
        }
      }
    }

    // languages a module registers with the system (Heroes of Faerun's Chondathan and the like)
    if (name) {
      const systemKey = utils.normalizeString(name);
      if (SystemHelpers.languageTree().get(systemKey)?.selectable) return systemKey;
    }
    // must be a custom language, return null
    return null;

  }

  getLanguagesFromModifiers(modifiers: IModifiersMod[]): I5eBaseProficiency {
    const languages = new Set<string>();
    const custom = new Set<string>();
    // DDB grants telepathy as a language whose value is the range in feet
    let telepathy = 0;

    modifiers
      .filter((mod) => mod.type === "language")
      .forEach((language) => {
        if (language.subType === "telepathy") {
          // some records give the range only in the restriction ("120 ft.")
          const range = Number(language.value)
            || Number((/^\s*(\d+)\s*(?:ft\.?|feet)\s*$/i).exec(language.restriction ?? "")?.[1] ?? 0);
          if (range > 0) {
            telepathy = Math.max(telepathy, range);
            return;
          }
          // with no range (unlimited, or unstated) it stays a named language as before
        }
        const result = ProficiencyFinder.getMappedLanguage({ name: language.friendlySubtypeName, key: String(language.value) });
        if (result) {
          languages.add(result);
        } else if (language.friendlySubtypeName !== "Choose a Language") {
          custom.add(language.friendlySubtypeName);
        }
      });

    if (this.ddb && !this.excludeCustom) {
      this.ddb.character.customProficiencies.forEach((proficiency) => {
        if (proficiency.type === 3) {
          // type 3 is LANGUAGE, 1 is SKILL, 2 is TOOL
          const result = ProficiencyFinder.getMappedLanguage({ name: proficiency.name });
          if (result) {
            languages.add(result);
          } else {
            custom.add(proficiency.name);
          }
        }
      });

      // load custom proficiencies in characterValues
      const customProfs = this.getCustomProficiencies("Languages");
      for (const prof of customProfs) {
        const result = ProficiencyFinder.getMappedLanguage({ name: prof });
        if (result) {
          languages.add(result);
        } else {
          custom.add(prof);
        }
      }
    }

    return {
      value: Array.from(languages),
      custom: Array.from(custom).map((entry) => utils.capitalize(entry)).join(";"),
      ...(telepathy > 0 ? { communication: { telepathy: { value: telepathy, units: "ft" } } } : {}),
    };
  }

  getSkillProficiency(skill: IDDBSkillsLookup, modifiers: IModifiersMod[] | null = null): number | null {
    if (!modifiers) {
      if (!this.ddb) return null;
      modifiers = DDBModifiers.getAllModifiers(this.ddb, { includeExcludedEffects: true });
    }

    const skillMatches = modifiers
      .filter((modifier) => modifier.friendlySubtypeName === skill.label)
      // a situational expertise ("checks made regarding an object's magical properties") is not a
      // standing one
      .filter((modifier) => !(modifier.type === "twice-proficiency" && modifier.restriction))
      .map((mod) => mod.type);

    const halfProficiency = modifiers.find(
      (modifier) =>
      // Jack of All trades/half-rounded down
        (modifier.type === "half-proficiency" && modifier.subType === "ability-checks")
          // e.g. champion for specific ability checks
          || this.isHalfProficiencyRoundedUp(skill.ability, modifiers),
    ) !== undefined
      ? 0.5
      : 0;

    // DDB sends expertise ("you add double your proficiency bonus") as twice-proficiency on items,
    // some species traits, and beside an expertise modifier on class features and feats. Only the
    // effects read it here: a character's base skills (character/skills.ts) do not, so an item's
    // expertise lives on its effect and leaves with the item.
    const proficient = skillMatches.includes("expertise") || skillMatches.includes("twice-proficiency")
      ? 2
      : skillMatches.includes("proficiency")
        ? 1
        : halfProficiency;

    return proficient;
  };


}
