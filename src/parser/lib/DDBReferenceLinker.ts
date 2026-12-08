import logger from "../../lib/Logger";
import utils from "../../lib/Utils";
import CompendiumHelper from "../../lib/CompendiumHelper";
import { DICTIONARY } from "../../config/_module";

const DDB_REFERENCE_INDEX_FIELDS = [
  "name",
  "flags.ddbimporter.id",
  "flags.ddbimporter.originalName",
  "system.source.rules",
];

/** shape of the compendium index entries cached on CONFIG.DDBI.compendium.index.* */
interface ICompendiumIndexEntry {
  _id: string;
  name: string;
  uuid: string;
  system: {
    source: {
      rules: string;
    };
  };
  flags: {
    ddbimporter: {
      id: string;
      originalName: string;
    };
  };
}
type TCompendiumIndex = ICompendiumIndexEntry[] & { compendiumRef?: boolean };

type TReferenceDocumentTypes = I5ePCItem | I5eFeatureItem | I5eMonsterItem | I5eVehicleItem | I5eClassItem;

const INDEX_COMPENDIUMS: TCompendiumTypes[] = [
  "spell",
  "spells",
  "item",
  "items",
  "magicitems",
  "monsters",
  "magicitem",
  "monster",
  "vehicle",
  "vehicles",
];

const ATTACK_ACTION_HINTS: Record<string, string> = {
  "Opportunity Attack": "Opportunity Attacks",
  "Grapple": "Grappling",
  "Shove": "Shoving",
  "Interact with an Object": "Use an Object",
};

/** DDB's image tags, whose text is an image reference with arguments. */
const IMAGE_TAGS = ["compimg", "s3compimg"];

const RULE_ADJUSTMENT: Record<string, string> = {
  "rule": "rules",
  "skill": "skills",
  "ability": "abilities",
  "condition": "conditions",
  "creatureType": "creatureTypes",
  "damageType": "damageTypes",
  "spellComponent": "spellComponents",
  "spellTag": "spellTags",
  "spellSchool": "spellSchools",
  "areaTargetType": "areaTargetTypes",
  "weaponMastery": "weaponMasteries",
  "action": "actions",
};

const SUPER_LOOSE = [
  "rules",
  "actions",
  "areaTargetTypes",
  "creatureTypes",
  "damageTypes",
];


export async function loadDDBCompendiumIndexes() {
  for (const i of INDEX_COMPENDIUMS) {
    await CompendiumHelper.loadCompendiumIndex(i, {
      fields: DDB_REFERENCE_INDEX_FIELDS,
    });
  }
}


/**
 * Splits DDB's "lookup;display" tag text ("Opportunity Attack;Opportunity Attacks") into the name to look
 * up and the text to show. Semicolons ending an HTML entity ("Leomund's&nbsp;Secret Chest") or inside a
 * tag's markup do not split; with several parts ("rust monster;s;rust monster's") the last non-blank
 * one is shown. A single element wrapping the whole text ("<em>Fireball;fireballs</em>") is returned
 * apart (`open`, `close`), to go around the link: Foundry matches a link inside one text node, so markup
 * in a link's label breaks it.
 */
function splitTagText(text: string): { lookup: string; display: string; open: string; close: string } {
  const whole = unwrapElement(text);
  const parts = whole.inner.split(/(?<!&#?[a-zA-Z0-9]+|<[^>]*);/);
  const lookup = parts[0];
  const shown = [...parts].reverse().find((part) => part.trim() !== "") ?? lookup;
  if (whole.open) return { lookup, display: shown, open: whole.open, close: whole.close };
  // each part in its own element ("<em>Fireball</em>;<em>fireballs</em>"): the shown part's goes outside
  const part = unwrapElement(shown);
  return { lookup, display: part.inner, open: part.open, close: part.close };
}

/** Splits off a single element enclosing the whole text; "<em>a</em>;<em>b</em>" is siblings, not one. */
function unwrapElement(text: string): { inner: string; open: string; close: string } {
  const outer = text.match(/^(<(\w+)[^>]*>)([\s\S]*)(<\/\2>)$/);
  if (!outer || new RegExp(`</?${outer[2]}\\b`, "i").test(outer[3])) return { inner: text, open: "", close: "" };
  return { inner: outer[3], open: outer[1], close: outer[4] };
}

/** An index entry's name for matching, a non-breaking space read as a space. */
function indexMatchName(name: string): string {
  return utils.nameString(name.replace(/\u00a0/g, " ")).toLowerCase();
}

/** Whether a name holds every word of another, in any order ("spikes, iron" covers "iron spikes"). */
function coversWords(name: string, other: string): boolean {
  const words = (text: string) => text.split(/[^\p{L}\p{N}']+/u).filter((word) => word !== "");
  const held = new Set(words(name));
  return words(other).every((word) => held.has(word));
}

/** A tag's text for matching against `indexMatchName`: markup stripped, `&nbsp;` (raw or decoded) as a space. */
function tagMatchName(tag: string): string {
  return indexMatchName(utils.stripHtml(tag.replace(/&nbsp;/g, " ")));
}

function findMatchingTagInIndex(type: string, tag: string): string {
  const { lookup, display, open, close } = splitTagText(tag);
  const index = foundry.utils.hasProperty(CONFIG.DDBI, `compendium.index.${type}`)
    ? foundry.utils.getProperty(CONFIG.DDBI, `compendium.index.${type}`) as TCompendiumIndex
    : undefined;
  if (!index) {
    logger.warn(`Unable to load compendium ${type}s`);
    return `${open}${display}${close}`;
  }
  const tagName = tagMatchName(tag);
  const match = index.find((entry) => indexMatchName(entry.name) === tagName);
  // a split tag ("Fireball;fireballs") rarely matches whole, then its parts are tried
  let found = match;
  if (!found && tagMatchName(lookup) !== tagName) {
    // DDB sometimes reverses the parts ("Iron Spikes;Spikes, Iron") or names more in the display ("Monodrone;Modron
    // Monodrone"), so the display part is tried when it holds every lookup word; a shorter display
    // ("Lycan&nbsp;Dagger;Dagger") would link the wrong document
    const lookupName = tagMatchName(lookup);
    const displayName = tagMatchName(display);
    const names = coversWords(displayName, lookupName) ? [lookupName, displayName] : [lookupName];
    found = names
      .map((name) => index.find((entry) => indexMatchName(entry.name) === name))
      .find((entry) => entry !== undefined);
  }
  if (found) {
    const label = foundry.utils.getProperty(CONFIG.DDBI, `compendium.label.${type}`);
    return `${open}@Compendium[${label}.${found._id}]{${display}}${close}`;
  }
  logger.info(`Unable to find tag parse compendium match in ${type} for ${tag}`);
  return `${open}${display}${close}`;
}

function generateDDBRuleLinks(): IDDBRuleLinksLookup {
  const rules: IDDBRuleLinksLookup = {
    "senses": { // CONFIG.DDB.senses
    },
    "actions": { // CONFIG.DDB.basicActions
    },
    "weaponproperties": { // CONFIG.DDB.weaponProperties
      // foundry does not yet have weapon property descriptions
    },
  };

  for (const sense of CONFIG.DDB.senses) {
    const slug = utils.normalizeString(sense.name) as string;
    if (CONFIG.DND5E.rules[slug]) {
      rules.senses[slug] = {
        reference: CONFIG.DND5E.rules[slug],
        label: sense.name,
        id: sense.id,
      };
    }
  }

  for (const action of CONFIG.DDB.basicActions) {
    const slug = utils.normalizeString(action.name);
    const hint = ATTACK_ACTION_HINTS[action.name];
    const ruleKey = CONFIG.DND5E.rules[slug] || !hint ? slug : utils.normalizeString(hint);
    if (CONFIG.DND5E.rules[ruleKey]) {
      rules.actions[slug] = {
        reference: CONFIG.DND5E.rules[ruleKey],
        label: action.name,
        id: action.id,
        ruleKey,
      };
    }
  }

  return rules;
}


/**
 * dnd5e 6 condition configs name themselves with `name`, where every other lookup here uses
 * `label`, so they are reshaped for the loose matcher. Pseudo-conditions (Burning, Falling,
 * Suffocation...) are ordinary words in prose; they keep their reference for explicit tags but are
 * marked so loose matching leaves them alone.
 */
function conditionLookups(): Record<string, IDDBRuleLink> {
  const conditions: Record<string, IDDBRuleLink> = {};
  for (const [key, value] of Object.entries(CONFIG.DND5E.conditionTypes ?? {})) {
    conditions[key] = { label: value.name, reference: value.reference, pseudo: value.pseudo };
  }
  return conditions;
}

function getRuleLookups() {
  if (CONFIG.DDBI.RULE_MATCHES) return CONFIG.DDBI.RULE_MATCHES;

  const baseRules: IDDBRuleLinksLookup = {
    "rules": {},
    // filled by the generateDDBRuleLinks merge below
    senses: {},
    actions: {},
    weaponproperties: {},
    "conditions": conditionLookups(),
    "skills": CONFIG.DND5E.skills ?? {},
    "abilities": CONFIG.DND5E.abilities ?? {},
    "creatureTypes": CONFIG.DND5E.creatureTypes ?? {},
    "damageTypes": CONFIG.DND5E.damageTypes ?? {},
    "spellComponents": CONFIG.DND5E.spellComponents ?? {},
    "spellTags": CONFIG.DND5E.spellTags ?? {},
    "spellSchools": CONFIG.DND5E.spellSchools ?? {},
    "areaTargetTypes": CONFIG.DND5E.areaTargetTypes ?? {},
    "weaponMasteries": CONFIG.DND5E.weaponMasteries ?? {},
  };

  const rules: Record<string, IDDBRuleLink> = {};
  for (const [key, value] of Object.entries(CONFIG.DND5E.rules)) {
    rules[key] = {
      label: utils.capitalize(key),
      reference: value,
    };
  }
  baseRules["rules"] = foundry.utils.mergeObject(foundry.utils.mergeObject({}, rules), baseRules.spellTags);
  CONFIG.DDBI.RULE_MATCHES = foundry.utils.mergeObject(baseRules, generateDDBRuleLinks());
  return CONFIG.DDBI.RULE_MATCHES;
}


/**
 * Replaces a rule based on the given type, reference, slug, and forceTrimCheck flag.
 *
 * @param {string} baseType The base type of the rule.
 * @param {string} text The text to be replaced/used as description.
 * @param {string} slug The slug to identify the rule.
 * @param {boolean} forceTrimCheck Optional flag to force trim check.
 * @returns {string} The replaced reference based on the rule.
 */
function ruleReplacer(baseType: string, text: string, slug: string, forceTrimCheck = false): string {
  if (slug.includes("Reference")) {
    return text;
  }
  const type = RULE_ADJUSTMENT[baseType] ?? baseType;

  const lookups = getRuleLookups();
  const rules = lookups[type];
  if (!rules) return text;

  // was includes("type") / type[trimmedSlug], literal string and string-index typos
  if (forceTrimCheck || ["abilities", "skills", "spellSchools"].includes(type)) {
    // ensure it's not a trimmed slug
    const trimmedSlug = slug.substring(0, 3).toLowerCase();
    if (rules[trimmedSlug] && rules[trimmedSlug].reference) {
      const result = `&Reference[${trimmedSlug}]{${text}}`;
      return result;
    }
  }

  if (rules[slug] && rules[slug].reference) {
    const result = `&Reference[${rules[slug].ruleKey ?? slug}]{${text}}`;
    return result;
  }

  // DDB also tags terms its basic action list lacks as actions ("Reaction", "Unarmed Strike")
  if (type === "actions" && lookups.rules[slug]?.reference) return `&Reference[${slug}]{${text}}`;

  return text;
}

/**
 * Replaces a tag in the given string with a modified version.
 *  /(\[([^\]]+)]([^[]+)\[\/([^\]]+)]/g;
 *
 * @param {string} match the entire matched string
 * @param {string} tagType tag name e.g. skills
 * @param {string} tagName tag name e.g. Acrobatics
 * @param {number} _p4 final tag closure
 * @param {number} _offset the zero-based index of the match in the string
 * @param {string} _string the input string
 * @returns {string} the modified string with the replaced tag
 */
function replaceTag(match: string, tagType: string, tagName: string, _p4: number, _offset: number, _string: string): string {
  if (!tagName) {
    logger.warn(`Unable to tag parse ${match}`);
    return match;
  }

  if (INDEX_COMPENDIUMS.includes(tagType as TCompendiumTypes)) {
    return findMatchingTagInIndex(tagType, tagName);
  }

  // an image tag's semicolons separate arguments ("[compimg]7707;center;600"), not a lookup from a display
  if (IMAGE_TAGS.includes(tagType)) return tagName;

  const { lookup, display, open, close } = splitTagText(tagName);
  const lowerCaseTag = utils.normalizeString(utils.stripHtml(lookup));
  return `${open}${ruleReplacer(tagType, display, lowerCaseTag)}${close}`;
}

/**
 * Parses loose rule references in the given text.
 * Fast and loose search and replace
 *
 * @param {string} text The text to parse rule references from
 * @param {boolean} superLoose Flag to indicate whether to allow super loose rule references
 * @returns {string} The parsed text with rule references replaced
 */
function parseLooseRuleReferences(text: string, superLoose = false) {
  for (const [type, entries] of Object.entries(getRuleLookups())) {
    // console.error(`Reference Check`, { text });

    if (!superLoose && SUPER_LOOSE.includes(type)) continue;
    for (const [key, value] of Object.entries(entries)) {
      if (!value.reference || !value.label || value.pseudo) continue;
      const newLinkRegex = new RegExp(`(&(?:amp;)*Reference)?(^| |\\(|\\[|>)(${value.label})( (saving throw:|check:|average=true|average=false))?(<\\/\\w+>)?(\\sDC (\\d\\d))?( |\\)|\\]|\\.|,|$|\\n|<)`, "ig");
      const replaceRuleNew = (match: string, p1: string, p2: string, p3: string, p4: string, p5: string, p6: string, p7: string, p8: string, p9: string) => {
        if (p1 || (p5 && p5.includes("average="))) return match; // already a reference match don't match this
        if (p5 && ["saving throw:", "check:"].includes(p5.toLowerCase().trim())) {
          const rollType = p5.toLowerCase() === "check:" ? "check" : "save";
          // console.warn("Unexpected Reference", { match, p1, p2, p3,p4, p5, p6, p7, p8, p9, rollType });
          const tag = p6 ? p6 : "";
          if (p7 && Number.isInteger(parseInt(p8))) {
            return `${p2}${p3}${p4}${tag}[[/${rollType} ${key} ${p8} format=long]]{${p7}}${p9}`;
          } else {
            return `${p2}[[/${rollType} ${key} format=long]]${tag}${p9}`;
          }
        }
        return match;
      };

      text = text.replaceAll(newLinkRegex, replaceRuleNew);

      const linkRegEx = new RegExp(`(&(?:amp;)*Reference)?(^| |\\(|\\[|>)(DC (\\d\\d) )?(${value.label})( (saving throw|check|average=true|average=false))?( \\(DC 8 plus your ${value.label} modifier and Proficiency Bonus\\))?( |\\)|\\]|\\.|,|$|\\n|<)`, "ig");
      const replaceRule = (match: string, p1: string, p2: string, p3: string, p4: string, p5: string, p6: string, p7: string, p8: string, p9: string) => {
        if (p1 || (p7 && p7.includes("average="))) return match; // already a reference match don't match this
        if (p7 && ["saving throw", "check"].includes(p7.toLowerCase())) {
          const rollType = p7.toLowerCase() === "check" ? "check" : "save";
          if (p3 && Number.isInteger(parseInt(p4))) {
            return `${p2}[[/${rollType} ${key} ${p4} format=long]]${p9}`;
          } else if (p8 && p8.includes("DC 8 plus your")) {
            return `${p2}[[/${rollType} ${key} dc=8+@abilities.${key}.mod+@prof ${p4 ?? ""} format=long]]${p9}`;
          } else {
            return `${p2}[[/${rollType} ${key} format=long]]${p9}`;
          }
        }
        if (type === "abilities") return match;
        return `${p2}${p3 ?? ""}&Reference[${value.ruleKey ?? key}]{${p5}}${p6 ?? ""}${p9}`;
      };
      text = text.replaceAll(linkRegEx, replaceRule);
    }
  }


  return text;
}

function parseHardCompendiumReferenceTag(type: string, text: string): string {
  const index = foundry.utils.hasProperty(CONFIG.DDBI, `compendium.index.${type}`)
    ? foundry.utils.getProperty(CONFIG.DDBI, `compendium.index.${type}`) as TCompendiumIndex
    : undefined;
  if (!index) {
    logger.warn(`Unable to load compendium ${type}s`);
    return text;
  }

  const referenceRegexReplacer = (_match: string, referenceName: string, postfix: string) => {
    const cMatch = index.find((f) => f.name.toLowerCase() === referenceName.toLowerCase());
    const replacedText = cMatch ? `@UUID[${cMatch.uuid}]{${referenceName}}` : referenceName;
    // console.warn("match", { match, document, prefix, spellName, postfix, compendium: this.spellCompendium.index, cMatch, replacedSpell });
    return `${replacedText}${postfix}`;
  };


  if (["spell", "spells"].includes(type.toLowerCase())) {
    // easiest, e.g.wand of fireballs
    const simpleStrongRegex = /(?:<strong>)([\w\s]*?)(?:<\/strong>)(\s*spell)/gi;
    text = `${text}`.replaceAll(simpleStrongRegex, referenceRegexReplacer);
    // <strong>cone of cold</strong> (5 charges)
    const chargeSpellRegex = /(?:<strong>)([\w\s]*?)(?:<\/strong>)(\s*\(\d* charge)/gi;
    text = `${text}`.replaceAll(chargeSpellRegex, referenceRegexReplacer);
  } else if (["item", "items", "magicitem", "magicitems"].includes(type)) {
    // easiest, e.g.wand of fireballs
    const simpleStrongRegex = /(?:<strong>)([\w\s]*?)(?:<\/strong>)(\s*item)/gi;
    text = `${text}`.replaceAll(simpleStrongRegex, referenceRegexReplacer);
  }

  return text;
}

function damageRollGenerator({ text, damageType, actor, document, extraMods = [] }: {
  text?: string; damageType?: string; actor?: I5eActorData; document?: TReferenceDocumentTypes; extraMods?: (string | number)[];
} = {}) {
  let result: string;
  const types = damageTypeWords(damageType);
  const damageHint = types.length > 0 ? ` type=${types.join("/")}` : "";
  const diceParse = utils.parseDiceString(text ?? "", undefined, "");
  const baseAbility = document
    ? foundry.utils.getProperty(document, "flags.monsterMunch.actionData.baseAbility") as T5eAbility
    : undefined;
  const mods = extraMods.join(" + ");

  if (baseAbility) {
    const actorAbilityValue = actor?.system.abilities?.[baseAbility]?.value;
    const baseAbilityMod = actorAbilityValue !== undefined ? utils.calculateModifier(actorAbilityValue) : diceParse.bonus;
    const bonusMod = (diceParse.bonus && diceParse.bonus !== 0) ? diceParse.bonus - baseAbilityMod : 0;
    const useMod = (diceParse.bonus && diceParse.bonus !== 0) ? ` + @abilities.${baseAbility}.mod ` : "";
    const finalMods = extraMods.length > 0
      ? `${useMod} + ${mods}`
      : useMod;

    // console.warn("RESULTS1", {
    //   text,
    //   diceParse,
    //   baseAbility,
    //   baseAbilityMod,
    //   bonusMod,
    //   useMod,
    //   finalMods,
    //   mods,
    // });

    const reParse = utils.diceStringResultBuild(diceParse.diceMap, diceParse.dice, bonusMod, finalMods, "");
    result = `[[/damage ${reParse.diceString}${damageHint} average=true]]`;
  } else {
    // console.warn("RESULTS2", {
    //   text,
    //   diceParse,
    //   baseAbility,
    //   document,
    //   mods
    // });
    // const reParse = utils.diceStringResultBuild(diceParse.diceMap, diceParse.dice, undefined, mods, "");
    // result = `[[/damage ${reParse.diceString}${damageHint} average=true]]`;
    const finalMods = extraMods.length > 0
      ? ` + ${mods}`
      : "";
    result = `[[/damage ${diceParse.diceString}${finalMods}${damageHint} average=true]]`;
  }

  return result;
}


// words allowed beside the damage types in "1d6 extra magical fire or cold damage"; "magical" and
// "nonmagical" describe the damage's source, not its type
const DAMAGE_TYPE_FILLER = new Set(["or", "and", "of", "points", "extra", "additional", "bonus", "magical", "nonmagical"]);

/**
 * The words of the text the damage regex took for a damage type, without the filler around the
 * types: "points of magical fire or cold" gives ["fire", "cold"], and "extra" gives none.
 */
function damageTypeWords(typeText?: string): string[] {
  return (typeText ?? "")
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((word) => word !== "" && !DAMAGE_TYPE_FILLER.has(word));
}

/**
 * Whether the words the damage regex took for a damage type ("fire", "fire or cold", "points of
 * magical piercing", or nothing) really are one. The type group takes any words before "damage",
 * so "Roll 1d20 if you are wearing the helm and take Fire damage" would otherwise become a 1d20
 * roll typed "if you are wearing the helm and take fire", which dnd5e cannot parse.
 */
function isDamageTypeText(typeText?: string): boolean {
  const damageTypes = DICTIONARY.actions.damageType.map((type) => type.name).filter(Boolean);
  return damageTypeWords(typeText).every((word) => damageTypes.includes(word));
}

const ENRICHER_DAMAGE_ACTIVITY_TYPES = ["attack", "damage", "save"];

/** A document's activities in the order dnd5e's enrichers search them. */
function documentActivities(document?: TReferenceDocumentTypes): I5eActivity[] {
  const activities = document
    ? foundry.utils.getProperty(document, "system.activities") as Record<string, I5eActivity> | undefined
    : undefined;
  return Object.values(activities ?? {});
}

/**
 * The single damage part dnd5e's bare `[[/damage]]` enricher would roll for this document, or
 * null when that is ambiguous. dnd5e picks the first attack/damage/save activity with damage, so
 * this only answers when exactly one such activity exists and it rolls exactly one part. An
 * attack's base weapon damage is unshifted onto its parts at prepare time, so it counts as one.
 */
function soleEnricherDamagePart(document?: TReferenceDocumentTypes): Partial<I5eDamagePart> | null {
  const activities = documentActivities(document);
  const baseDamage = foundry.utils.getProperty(document ?? {}, "system.damage.base") as Partial<I5eDamagePart> | undefined;
  const hasBase = document?.type === "weapon"
    && !!baseDamage && (!!baseDamage.denomination || !!(baseDamage.custom?.enabled && baseDamage.custom.formula));

  const damaging = activities.flatMap((activity) => {
    if (!ENRICHER_DAMAGE_ACTIVITY_TYPES.includes(activity.type ?? "")) return [];
    const damage = (activity as { damage?: I5eActivityDamage }).damage;
    const parts: Partial<I5eDamagePart>[] = [...(damage?.parts ?? [])];
    if (activity.type === "attack" && (damage?.includeBase ?? true) && hasBase) parts.unshift(baseDamage!);
    return parts.length > 0 ? [parts] : [];
  });

  if (damaging.length !== 1 || damaging[0].length !== 1) return null;
  return damaging[0][0];
}

/**
 * Whether a damage part rolls the dice and types written in the text, so `[[/damage]]` would
 * render the same numbers the stat block prints.
 */
function damagePartMatchesText(part: Partial<I5eDamagePart>, diceText: string, damageTypes: string[]): boolean {
  const diceParse = utils.parseDiceString(diceText, undefined, "");
  if (diceParse.diceMap.length !== 1) return false;
  const { count, die } = diceParse.diceMap[0];
  const partTypes = part.types ?? [];
  if (partTypes.length !== damageTypes.length || !damageTypes.every((type) => partTypes.includes(type))) return false;
  if (part.custom?.enabled) {
    return new RegExp(`(^|[^\\d])${count}d${die}([^\\d]|$)`).test(part.custom.formula ?? "");
  }
  return Number(part.number) === count && Number(part.denomination) === die;
}

export function parseDamageRolls({ text, document, actor, linkActivity = false }: {
  text: string;
  document?: TReferenceDocumentTypes;
  actor?: I5eActorData;
  /** Collapse a lone damage roll to `[[/damage average=true]]`, read from the document's activity. */
  linkActivity?: boolean;
}) {
  // (2d8 + 3) piercing damage
  // [[/damage 2d6 fire average=true]]
  // 5 (1d4 + 3) piercing damage plus 10 (3d6) psychic damage, or 1 piercing damage plus 10 (3d6) psychic damage while under the effect of Reduce.

  const strippedHtml = utils.stripHtml(`${text}`).trim();

  const hitIndex = strippedHtml.indexOf("Hit:");
  let hit = (hitIndex > 0) ? strippedHtml.slice(hitIndex) : `${strippedHtml}`;
  hit = hit.split("At the end of each")[0].split("At the start of each")[0];
  hit = hit.replace(/[–-–−]/g, "-");
  const damageExpression = new RegExp(/((?:takes\s+|plus\s+|or take\s+|taking\s+)|(?:[\w]*\s+))(?:([0-9]+))?(?:\s*\(?([0-9]*d[0-9]+(?:\s*[-+]\s*(?:[0-9]+|PB|the spell[’']s level))*(?:\s+plus [^)]+)?)\)?)\s*([\w ]*?)\s*damage/gi);

  const matches = [...hit.matchAll(damageExpression)];
  const regainExpression = new RegExp(/(regains|regain)\s+?(?:([0-9]+))?( *\(?([0-9]*d[0-9]+(?:\s*[-+]\s*[0-9]+)??)\)?)?\s+hit\s+points/);

  const regainMatch = hit.match(regainExpression);

  logger.debug(`${document?.name} Damage matches`, { hit, matches, regainMatch });

  const includesDiceRegExp = /[0-9]*d[0-9]+/;

  // collected first and applied in text order once we know whether the roll can come from the activity
  const replacements: ({ match: string; prefix: string; damage: string; damageType: string; bonusMods: string[] }
    | { match: string; replacement: string })[] = [];

  for (const dmg of matches) {
    if (dmg[1] == "DC " || dmg[4] == "hit points by this" || !isDamageTypeText(dmg[4])) {
      continue;
    }

    const bonusMods = [];
    if (dmg[3]?.includes(" + PB") || dmg[3]?.includes(" plus PB")) bonusMods.push("@prof");
    if (dmg[3] && (/the spell[’']s level/i).test(dmg[3])) bonusMods.push("@item.level");

    const damage = bonusMods.length > 0
      ? `${dmg[2]}${dmg[3].replace(" + PB", "").replace(" plus PB", "").replace(" + the spell’s level", "").replace(" + the spell's level", "")}`
      : dmg[3] && dmg[3].startsWith("d") // satisfies parsing where no average damage e.g. horn of blasting summary
        ? `${dmg[2] ?? ""}${dmg[3] ?? ""}`
        : dmg[3] ?? dmg[2];

    if (damage && includesDiceRegExp.test(damage)) {
      replacements.push({ match: dmg[0], prefix: dmg[1], damage, damageType: dmg[4], bonusMods });
    } else {
      const noDiceRegex = /(\d+) (\w+) damage/i;
      const fixedDamageMatch = dmg[0].match(noDiceRegex);
      // console.warn("no dice match",{
      //   noDiceRegex,
      //   fixedDamageMatch,
      //   dmg
      // })
      if (fixedDamageMatch) {
        replacements.push({
          match: fixedDamageMatch[0],
          replacement: `[[/damage ${fixedDamageMatch[1]} ${fixedDamageMatch[2].toLowerCase()} average=false]] damage`,
        });
      }
    }
  }

  // A stat block line with one damage roll that the document's only damage part rolls can let
  // dnd5e render it from the activity, so the text follows any later edit to the activity.
  const diceReplacements = replacements.filter((r) => "damage" in r);
  const solePart = linkActivity && replacements.length === 1 && diceReplacements.length === 1
    ? soleEnricherDamagePart(document)
    : null;
  const soleDice = diceReplacements[0];
  const useActivityDamage = !!solePart && soleDice.bonusMods.length === 0
    && damagePartMatchesText(solePart, soleDice.damage, damageTypeWords(soleDice.damageType));

  for (const replacement of replacements) {
    if (!("damage" in replacement)) {
      text = text.replace(replacement.match, replacement.replacement);
      continue;
    }
    const { match, prefix, damage, damageType, bonusMods } = replacement;
    const parsedDiceDamage = useActivityDamage
      ? "[[/damage average=true]]"
      : damageRollGenerator({ text: damage, damageType, actor, document, extraMods: bonusMods });
    text = text.replace(match, `${prefix} ${parsedDiceDamage} damage`);
  }

  if (regainMatch) {
    const damageValue = regainMatch[4]
      ? regainMatch[2] && !regainMatch[3].includes("(")
        ? `${regainMatch[2]}${regainMatch[4]}`
        : regainMatch[4]
      : regainMatch[2];
    const parsedDiceDamage = Number.isInteger(parseInt(damageValue))
      ? `[[/damage ${damageValue} type=heal average=false]]`
      : damageRollGenerator({ text: damageValue, damageType: "heal", actor, document });
    const replaceValue = `${regainMatch[1]} ${parsedDiceDamage} hit points`;
    // console.warn("DAMAGE PARSE", {
    //   regainMatch,
    //   damageValue,
    //   parsedDiceDamage,
    //   replaceValue,
    // });

    text = text.replace(regainMatch[0], replaceValue);
  }

  return text;
}

const ATTACK_LABEL_EMPHASIS = /<em>\s*((?:Melee|Ranged|Melee\s+or\s+Ranged)\s+(?:|Weapon|Spell)\s*(?:Attack|Attack Roll):\s*)<\/em>/i;

/**
 * The stat block target wordings that dnd5e's 2014 extended attack enricher stands in for, given
 * what it prints from the activity's `target.affects`. A 2014 "one target" means a creature or an
 * object, so it is accepted for `creatureOrObject` even though dnd5e prints the longer wording.
 */
function extendedAttackTargetWordings(activity: I5eActivity): string[] {
  const affects = activity.target?.affects;
  if (affects?.special) return [];
  if (!["", "1", undefined, null].includes(affects?.count as string | undefined | null)) return [];
  switch (affects?.type ?? "") {
    case "":
    case "any":
      return ["one target"];
    case "creature":
      return ["one creature"];
    case "creatureOrObject":
      return ["one target", "one creature or object"];
    default:
      return [];
  }
}

/**
 * Replace an attack's stat block preamble with `[[/attack extended]]` when dnd5e will render the
 * same words from the attack activity: the attack type, to-hit and range for both rulesets, and
 * on 2014 stat blocks the target too ("reach 5 ft., one target"). Text that says more than the
 * enricher prints only has its to-hit replaced. Returns null when the preamble is not recognised.
 */
function replaceAttackPreamble(text: string, activity: I5eActivity, rules?: string): string | null {
  // the emphasis is only dropped when it wraps the attack label alone, as the enricher prints its own
  const unwrapped = text.replace(ATTACK_LABEL_EMPHASIS, "$1");
  const preamble = /(?:Melee|Ranged|Melee\s+or\s+Ranged)\s+(?:|Weapon\s+|Spell\s+)(?:Attack|Attack Roll):\s*(?<toHit>[+-]\d+(?:\s*(?:plus|\+)\s*PB)?(?:\s+to\s+hit)?)(?<range>,\s*(?:reach|range)\s+[\d/]+\s*ft(?:\.?\s*or\s+(?:reach|range)\s+[\d/]+\s*ft)?)?(?<target>\.?,\s*(?<targetWords>one\s+(?:creature\s+or\s+object|\w+))(?=\.))?/i;
  const match = unwrapped.match(preamble);
  if (!match?.groups) return null;

  if (rules === "2014") {
    const targetWords = match.groups.targetWords?.replace(/\s+/g, " ").toLowerCase() ?? "";
    if (!match.groups.range || !extendedAttackTargetWordings(activity).includes(targetWords)) {
      // dnd5e always appends a target on 2014 stat blocks, so keep the written range and target
      // and only let the enricher roll the to-hit
      return text.replace(match.groups.toHit, "[[/attack]]");
    }
  }

  // the 2024 enricher prints no target, so any written target stays after the range
  const consumed = rules === "2014" ? match[0] : match[0].slice(0, match[0].length - (match.groups.target?.length ?? 0));
  return unwrapped.replace(consumed, "[[/attack extended]]");
}

export function parseToHitRoll({ text, document, rules }: {
  text: string;
  document?: TReferenceDocumentTypes;
  /** the stat block ruleset, which decides whether dnd5e prints the target in an extended attack */
  rules?: string;
}): string {

  text = text.replace("<strong></strong>", "");
  if (!document) return text;

  const matches = utils.stripHtml(`${text}`).trim().match(
    // /(?:Melee|Ranged|Melee\s+or\s+Ranged)\s+(?:|Weapon|Spell)\s*Attack:\s*([+-]\d+|your (?:\w+\s*)*)(?:,)?\s+(plus PB\s|\+ PB\s)?to\s+hit/i,
    /(?<range>Melee|Ranged|Melee\s+or\s+Ranged)\s+(?<type>|Weapon|Spell)\s*(?<attackRoll>Attack|Attack Roll):\s*(?<toHitString>(?<bonus>[+-]\d+|your (?:\w+\s*)*)\s*(?<pb>plus PB\s|\+ PB\s)?(?:to\s+hit,|,|\(|\.))(?: reach \d+ ft)?/i,
  );

  const toHit = matches && Number.isInteger(parseInt(matches.groups?.bonus ?? ""));


  if (!toHit) return text;

  const useExtendedAttackEnricher = true;
  if (useExtendedAttackEnricher) {
    // dnd5e's bare attack enricher reads the item's first attack activity
    const attackActivity = documentActivities(document).find((activity) => activity.type === "attack");
    const documentRules = foundry.utils.getProperty(document, "system.source.rules") as string | undefined;
    const activityText = attackActivity
      ? replaceAttackPreamble(text, attackActivity, rules ?? documentRules)
      : null;
    if (activityText !== null) return activityText;

    text = text.replace(ATTACK_LABEL_EMPHASIS, "$1");
    text = text.replace(matches[0], "[[/attack extended]],").replace(",.", ".");

    return text;
  }

  const ability = foundry.utils.getProperty(document, "flags.monsterMunch.actionData.baseAbility");
  const proficient = foundry.utils.getProperty(document, "flags.monsterMunch.actionData.proficient") ? " + @prof" : "";
  const extraNum = foundry.utils.getProperty(document, "flags.monsterMunch.actionData.extraAttackBonus");
  const extra = extraNum === 0 ? "" : ` + ${extraNum}`;
  const result = `[[/roll 1d20 + @abilities.${ability}.mod${proficient}${extra}]]`;

  text = text.replace(matches[1], result);

  return text;

}

export function parseTags(text: string): string {
  for (const tag of ["spell", "item", "spells", "items"]) {
    text = parseHardCompendiumReferenceTag(tag, text);
  }
  const tagRegEx = /\[([^\]]+)]{?([^[}]+)}?\[\/([^\]]+)]/g;
  const matches = text.match(tagRegEx);
  if (matches) {
    return text.replaceAll(tagRegEx, replaceTag);
  }
  if (utils.getSetting<boolean>("use-loose-srd-reference-matching")) {
    const superLoose = utils.getSetting<boolean>("use-super-loose-srd-reference-matching");
    text = parseLooseRuleReferences(text, superLoose);
  }
  return text;
}


export async function importCacheLoad() {
  await loadDDBCompendiumIndexes();
  getRuleLookups();
}

const COMPENDIUM_MAP: Record<string, string> = {
  "spells": "spells",
  "magicitems": "items",
  "weapons": "items",
  "armor": "items",
  "adventuring-gear": "items",
  "monsters": "monsters",
  "vehicles": "vehicles",
};

// const DDB_MAP = {
//   "spells": "spells",
//   "magicitems": "magic-items",
//   "weapons": "equipment",
//   "armor": "equipment",
//   "adventuring-gear": "equipment",
//   "monsters": "monsters",
//   "vehicles": "vehicles",
// };

// <a class=\"tooltip-hover spell-tooltip\" href=\"/spells/2095-feather-fall\" aria-haspopup=\"true\" data-tooltip-href=\"/spells/2095-tooltip\" data-tooltip-json-href=\"/spells/2095/tooltip-json\">Feather Fall</a>
// <a class=\"tooltip-hover monster-tooltip\" href=\"/monsters/16781-ancient-green-dragon\" aria-haspopup=\"true\" data-tooltip-href=\"/monsters/16781-tooltip\" data-tooltip-json-href=\"/monsters/16781/tooltip-json\">ancient</a>
function replaceHREFLookupLinks(doc: Document, actor?: I5eActorData): Document {
  const sourceRules = actor ? foundry.utils.getProperty(actor, "system.source.rules") : undefined;
  const flagRules = actor && foundry.utils.getProperty(actor, "flags.ddbimporter.is2014")
    ? "2014"
    : actor && foundry.utils.getProperty(actor, "flags.ddbimporter.is2024")
      ? "2024"
      : undefined;
  const rules = sourceRules ?? flagRules ?? "2014";
  let npcLookup = null;

  if (actor) {
    const label = foundry.utils.getProperty(CONFIG.DDBI, `compendium.label.monsters`);
    npcLookup = {
      compendiumRef: true,
      uuid: `${label}.${actor._id}`,
    };
  }

  for (const lookupKey in COMPENDIUM_MAP) {
    const compendiumLinks = doc.querySelectorAll<HTMLAnchorElement>(`a[href*="/${lookupKey}/"]`);
    const lookupRegExp = new RegExp(`/${lookupKey}/([0-9]*)-(.*)`);
    compendiumLinks.forEach((node) => {
      const lookupMatch = node.href.match(lookupRegExp);

      const lookupValue = foundry.utils.hasProperty(CONFIG.DDBI, `compendium.index.${COMPENDIUM_MAP[lookupKey]}`)
        ? foundry.utils.getProperty(CONFIG.DDBI, `compendium.index.${COMPENDIUM_MAP[lookupKey]}`) as TCompendiumIndex
        : undefined;
      if (!lookupValue) {
        logger.warn(`Unable to load compendium for ${lookupKey}`);
      }

      if (lookupValue && lookupMatch) {
        const name = lookupMatch[2].split("-").join(" ");
        // a monster linking to itself points at its own compendium entry; any other unmatched link
        // must not, or e.g. "ancient" in an adult dragon's text links to the adult dragon
        const isSelfLink = lookupKey === "monsters" && !!actor
          && (String(foundry.utils.getProperty(actor, "flags.ddbimporter.id")) === lookupMatch[1]
            || utils.normalizeString(actor.name ?? "").toLowerCase() === utils.normalizeString(name).toLowerCase());
        const lookupEntry = lookupValue.find((e) =>
          e.name.split(" ").map((n) => utils.normalizeString(n)).join(" ").toLowerCase() == name.toLowerCase()
          && e.system?.source?.rules === rules,
          // we would normally prefer and id lookup, but right now the ids to spells and monsters reference legacy version on 2024 monsters
        )
        ?? (isSelfLink ? npcLookup : null)
        ?? lookupValue.find((e) => e.flags?.ddbimporter?.id == lookupMatch[1]);

        if (lookupEntry) {
          const prefix = lookupValue.compendiumRef ? "Compendium" : "UUID";
          doc.body.innerHTML = doc.body.innerHTML.replace(node.outerHTML, `@${prefix}[${lookupEntry.uuid}]{${node.textContent}}`);
        } else {
          node.setAttribute("href", node.href.replace(document.location.origin, "https://www.dndbeyond.com"));
          logger.warn(`NO Lookup Compendium Entry for ${node.outerHTML}, using key "${lookupKey}"`, {
            lookupRegExp,
            lookupKey,
            href: node.href,
            name,
            lookupValue,
            rules,
          });
        }
      } else {
        node.setAttribute("href", node.href.replace(document.location.origin, "https://www.dndbeyond.com"));
        logger.warn(`NO Lookup Compendium for ${node.outerHTML}, using key "${lookupKey}"`, {
          lookupRegExp,
          lookupKey,
          href: node.href,
        });
      }
    });
  }

  return doc;
};

const TOOLTIP_MAP = {
  "skills": {
    path: "DDBI.DICTIONARY.actor.skills",
    id: "valueId",
    foundry: "subType",
  },
  "conditions": {
    path: "DDBI.DICTIONARY.conditions",
    id: "ddbId",
    foundry: "foundry",
  },
  "senses": {
    path: "DDBI.DICTIONARY.actor.senses",
    id: "id",
    foundry: "name",
  },
};

// <a class=\"tooltip-hover skill-tooltip\" href=\"/sources/dnd/free-rules/playing-the-game#Skills\" aria-haspopup=\"true\" data-tooltip-href=\"/skills/6-tooltip\" data-tooltip-json-href=\"/skills/6/tooltip-json\">Arcana</a>
// <a class=\"tooltip-hover sense-tooltip\" href=\"/sources/dnd/free-rules/rules-glossary#Blindsight\" aria-haspopup=\"true\" data-tooltip-href=\"/senses/1-tooltip\" data-tooltip-json-href=\"/senses/1/tooltip-json\">Blindsight</a>
// <a class=\"tooltip-hover sense-tooltip\" href=\"/sources/dnd/free-rules/rules-glossary#Darkvision\" aria-haspopup=\"true\" data-tooltip-href=\"/senses/2-tooltip\" data-tooltip-json-href=\"/senses/2/tooltip-json\">Darkvision</a>
// <a class=\"tooltip-hover condition-tooltip\" href=\"/sources/dnd/free-rules/rules-glossary#CharmedCondition\" aria-haspopup=\"true\" data-tooltip-href=\"/conditions/2-tooltip\" data-tooltip-json-href=\"/conditions/2/tooltip-json\">Charmed</a>
// <a class=\"tooltip-hover condition-tooltip\" href=\"/sources/dnd/free-rules/rules-glossary#PoisonedCondition\" aria-haspopup=\"true\" data-tooltip-href=\"/conditions/11-tooltip\" data-tooltip-json-href=\"/conditions/11/tooltip-json\">Poisoned</a>
// <a class=\"tooltip-hover condition-tooltip\" href=\"/sources/dnd/free-rules/rules-glossary#ExhaustionCondition\" aria-haspopup=\"true\" data-tooltip-href=\"/conditions/4-tooltip\" data-tooltip-json-href=\"/conditions/4/tooltip-json\">Exhaustion</a>
function replaceHREFRules(doc: Document): Document {
  for (const [lookupKey, lookupData] of Object.entries(TOOLTIP_MAP)) {
    const compendiumLinks = doc.querySelectorAll<HTMLAnchorElement>(`a[data-tooltip-json-href*="/${lookupKey}/"]`);
    const lookupRegExp = new RegExp(`/${lookupKey}/([0-9]*)/`);
    compendiumLinks.forEach((node) => {
      const lookupMatch = node.outerHTML.match(lookupRegExp);
      const dict = foundry.utils.getProperty(CONFIG, lookupData.path) as Record<string, any>[];
      const data = lookupMatch
        ? dict.find((d) => Number.parseInt(d[lookupData.id]) === Number.parseInt(lookupMatch[1]))
        : undefined;

      // a missing dictionary match previously crashed here
      const lookupValue = data?.[lookupData.foundry];

      if (lookupValue) {
        const lowerCaseTag = utils.normalizeString(lookupValue);
        const replacement = ruleReplacer(lookupKey, lookupValue, lowerCaseTag);
        doc.body.innerHTML = doc.body.innerHTML.replace(node.outerHTML, replacement);
      } else {
        node.setAttribute("href", node.href.replace(document.location.origin, "https://www.dndbeyond.com"));
        logger.warn(`NO Lookup Compendium for ${node.outerHTML}, using key "${lookupKey}"`, {
          lookupRegExp,
          lookupKey,
          href: node.href,
        });
      }
    });
  }

  return doc;
}

// Not handled
// <span data-dicenotation=\"1d20+5\" data-rolltype=\"to hit\" data-rollaction=\"Wind Staff\">+5</span>
// <span data-dicenotation=\"1d8+3\" data-rolltype=\"damage\" data-rollaction=\"Wind Staff\" data-rolldamagetype=\"Bludgeoning\">(1d8 + 3)</span>
// <span data-dicenotation=\"1d6\" data-rolltype=\"recharge\" data-rollaction=\"Poison Breath\">(Recharge 5–6)</span>

function removeDDBToolTipLinks(doc: Document) {
  const compendiumLinks = doc.querySelectorAll(`a[data-tooltip-href*="/"]`);
  compendiumLinks.forEach((node) => {
    doc.body.innerHTML = doc.body.innerHTML.replace(node.outerHTML, node.innerHTML);
  });
  const rollTypeLinks = doc.querySelectorAll(`a[data-rolltype*="/"]`);
  rollTypeLinks.forEach((node) => {
    doc.body.innerHTML = doc.body.innerHTML.replace(node.outerHTML, node.innerHTML);
  });
  return doc;
}


export function replaceMonsterALinks(str: string, actor: I5eActorData): string {
  let doc = utils.htmlToDoc(str);
  doc = replaceHREFLookupLinks(doc, actor);
  doc = replaceHREFRules(doc);
  doc = removeDDBToolTipLinks(doc);
  return doc.body.innerHTML;
}


export async function replaceMonsterNameBadLinks(str: string, actor: I5eActorData): Promise<string> {

  const sourceRules = foundry.utils.getProperty(actor, "system.source.rules");
  const flagRules = foundry.utils.getProperty(actor, "flags.ddbimporter.is2014")
    ? "2014"
    : foundry.utils.getProperty(actor, "flags.ddbimporter.is2024")
      ? "2024"
      : undefined;
  const rules = sourceRules ?? flagRules ?? "2014";
  const name = actor?.name ?? "Unknown";

  const pack = CompendiumHelper.getCompendiumType("monsters", false);
  if (!pack) {
    logger.warn("replaceMonsterNameBadLinks: unable to load monsters compendium");
    return str;
  }
  await pack.getIndex({ fields: ["name", "system.source.rules"] });

  const packs: Record<string, typeof pack> = {
    "monsters": pack,
  };

  str = utils.nameString(str);

  const functionReplaceMatch = (str: string, search: string, substitute: string, type: string) => {
    const indexMatch = packs[type]?.index.find((i: any) =>
      i.name.toLowerCase() === search.toLowerCase()
      && i.system?.source?.rules === rules,
    );
    if (indexMatch) {
      const replaceText = `@UUID[${indexMatch.uuid}]{${substitute}}`;
      str = str.replaceAll(search, replaceText);
    } else {
      // these are not always monsters, sometimes they are references to other things like spells, conditions, rules, etc
      // const label = foundry.utils.getProperty(CONFIG.DDBI, `compendium.label.monsters`);
      // const replaceText = `@Compendium[${label}.${match[1]}]{${match[1]}${post}}`;
      str = str.replaceAll(search, `${substitute}`);
    }
    return str;
  };

  // outliers
  // wolf;wolves
  // or swarm of rats;rats
  // surprise;surprised
  // grapple;grappling
  // shape-shifting;shape-shifts
  // red slaad;red slaadi
  // suffocation;suffocating
  // carpet of flying;Carpets of Flying


  const outliers = [
    { lookup: "wolf", linkWord: "wolves", hint: "monsters" },
    { lookup: "swarm of rats", linkWord: "rats", hint: "monsters" },
    // { lookup: "red slaad", linkWord: "red slaadi", hint: "monsters" },
    { lookup: "surprise", linkWord: "surprised", hint: "rules" },
    { lookup: "grapple", linkWord: "grappling", hint: "rules" },
    { lookup: "suffocation", linkWord: "suffocating", hint: "rules" },
    { lookup: "shape-shifting", linkWord: "shape-shifts", hint: "feature" },
    { lookup: "shape-shifting", linkWord: "shape-shift", hint: "feature" },
    { lookup: "fist of Bane;", linkWord: "fists of Bane", hint: "monsters" },
    // { lookup: "priest of osybus", linkWord: "priests of Osybus", hint: "monsters" },
    { lookup: "Necromite of Myrkul", linkWord: "Necromites", hint: "monsters" },
    { lookup: "Skull Lasher of Myrkul", linkWord: "Skull lashers", hint: "monsters" },
    { lookup: "necromancer wizard", linkWord: "necromancer", hint: "monsters" },
    { lookup: "ox", linkWord: "oxen", hint: "monsters" },
    { lookup: "Aurumach Rilmani", linkWord: "aurumachs", hint: "monsters" },
    { lookup: "greater star spawn emissary", linkWord: "greater", hint: "monsters" },
    { lookup: "Swarm of Gremishkas", linkWord: "swarms", hint: "monsters" },
    { lookup: "Magic", linkWord: "Cast a Spell", hint: "rules" },
    { lookup: "resistance", linkWord: "potion of resistance", hint: "rules" },


    // master of souls;Masters of Souls
    // Skull Lasher of Myrkul;Skull lashers
    // necromancer wizard;necromancer
    // carpet of flying;Carpets of Flying

  ];

  const outlierMatchResults = [];

  for (const outlier of outliers) {
    const matchRegex = new RegExp(`\\b(${outlier.lookup});(${outlier.linkWord})\\b`, "ig");
    const outlierMatches = [...str.matchAll(matchRegex)];
    outlierMatchResults.push(outlierMatches);
    for (const match of outlierMatches) {
      str = functionReplaceMatch(str, match[0], outlier.linkWord, outlier.hint);
    }
  }

  // examples: Yeti (Chilling Gaze), Vampire (Children of the Night), Necromancer Wizard (Summon Undead).
  const monsterSimpleMatchRegex = /\b(([\w']+)\s*(of|)(\s\w*|)(\s\w*|));(\2(?:s|es|'s|)\s*\3\4(?:s|)\5(?:s|es|'s|i|))\b/ig;
  const matchSimpleAll = [...str.matchAll(monsterSimpleMatchRegex)];
  for (const match of matchSimpleAll) {
    str = functionReplaceMatch(str, match[0], match[6], "monsters");
  }

  // if (!CONFIG.debug.ddbimporter.referenceLinking) return str;
  const finalMatchRegex = /\b(\w+);(\w+)\b/ig;
  const remainingMatches = [...str.matchAll(finalMatchRegex)];
  if (remainingMatches && remainingMatches.length > 0) {
    if (!CONFIG.DDBI.remaining) {
      CONFIG.DDBI.remaining = [];
    }
    CONFIG.DDBI.remaining.push({
      name,
      str,
      remainingMatches,
      matchSimpleAll,
      outlierMatchResults,
    });
  }
  return str;

}

export async function parseMonsterDescription({
  text,
  document,
  actor,
  linkActivity = true,
}: {
  text: string;
  document: TReferenceDocumentTypes;
  actor: I5eActorData;
  /**
   * Whether a lone damage roll may become a bare `[[/damage]]` read from the document's activity.
   * Off for activity descriptions, which are not always enriched relative to the item.
   */
  linkActivity?: boolean;
}): Promise<string> {
  let description = replaceMonsterALinks(text, actor);
  description = parseDamageRolls({ text: description, document, actor, linkActivity }) ?? description;
  description = parseToHitRoll({
    text: description,
    document,
    rules: actor ? foundry.utils.getProperty(actor, "system.source.rules") as string | undefined : undefined,
  });
  description = parseTags(description);
  return replaceMonsterNameBadLinks(description, actor);
}
