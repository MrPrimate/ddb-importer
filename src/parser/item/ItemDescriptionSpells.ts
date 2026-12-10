import { NUMBER_MATRIX } from "../../config/dictionary/generics/numbers";
import {
  ITEM_DESCRIPTION_SPELL_ALIASES, ITEM_DESCRIPTION_SPELL_IGNORED_NAMES, ITEM_DESCRIPTION_SPELL_RULE_TERMS,
} from "../../config/dictionary/parsing/itemSpells";

interface IDescriptionBlock {
  kind: "para" | "item" | "row" | "header";
  text: string;
  cells: string[];
  /** lowercased text of the bold, italic and linked runs in the block */
  emphasis: Set<string>;
}

interface ISpellMatcher {
  regex: RegExp;
  byName: Map<string, string>;
}

interface IFoundName {
  name: string;
  start: number;
  end: number;
  /** the parenthetical right after the name */
  own: { text: string; length: number };
}

interface ISpellAttributes {
  charges: number | null;
  maxCharges: number | null;
  dc: number | null;
  /** the item's printed spell attack bonus ("using a spell attack bonus of +8") */
  attack: number | null;
  castAtLevel: number | null;
}

/**
 * Reads the spells a magic item casts from its description. DDB ships an item's spells only once
 * ddb-proxy has seen a character holding it, so for the rest the description is the only source.
 *
 * Item text names its spells three ways, never as links: Title Case in 2024 printings ("cast Speak
 * with Dead"), bold lowercase in 2014 ones ("<strong>fireball</strong> (3 charges)"), and as "the X
 * spell". Names are therefore matched against a known list of spell names, inside sentences that
 * grant a cast ("you can expend 1 charge to cast X", "you can use it to cast X") and in the list or
 * table that follows a lead-in such as "cast one of the following spells". A bare one-word name
 * (Light, Fear, Dawn) has to be capitalised, emphasised, written as "the X spell" or be a list
 * entry, since the same word turns up in ordinary prose ("until the next dawn").
 */
export default class ItemDescriptionSpells {

  static #matcherCache = new Map<string, ISpellMatcher>();

  // the same name list object is passed for every item of an import, so it skips the key build
  static #matcherByList = new WeakMap<object, ISpellMatcher>();

  static #numberWords = new Map<string, number>(NUMBER_MATRIX
    .filter((entry) => !entry.natural.includes(" ") && entry.natural !== "a")
    .map((entry) => [entry.natural, entry.num]));

  static #countPattern = `(\\d+|${NUMBER_MATRIX.filter((entry) => !entry.natural.includes(" ") && entry.natural !== "a").map((entry) => entry.natural).join("|")})`;

  static #count(value: string | undefined): number | null {
    if (!value) return null;
    const lower = value.toLowerCase();
    if ((/^\d+$/).test(lower)) return Number(lower);
    return ItemDescriptionSpells.#numberWords.get(lower) ?? null;
  }

  static normalizeText(text: string): string {
    return text
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/&rsquo;|&lsquo;|&#8217;|&#8216;|&#39;|&apos;/gi, "'")
      .replace(/&ldquo;|&rdquo;|&quot;|&#8220;|&#8221;/gi, "\"")
      .replace(/&ndash;|&mdash;|&#8211;|&#8212;/gi, "-")
      .replace(/&bull;|&#8226;/gi, "•")
      .replace(/&#(\d+);/g, (_match, code) => String.fromCharCode(Number(code)))
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&amp;/gi, "&")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, "\"")
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u00A0/g, " ")
      .replace(/\s+/g, " ");
  }

  /** The description as paragraphs, list items and table rows, with each one's emphasised runs. */
  static blocks(html: string): IDescriptionBlock[] {
    const blocks: IDescriptionBlock[] = [];
    let kind: IDescriptionBlock["kind"] = "para";
    let text = "";
    let emphasis = new Set<string>();
    let emphasisDepth = 0;
    let emphasisStart = 0;
    let cells: string[] | null = null;
    let cellStart = 0;
    let rowIsHeader = false;

    const flush = (nextKind: IDescriptionBlock["kind"]) => {
      const clean = ItemDescriptionSpells.normalizeText(text).trim();
      if (clean !== "") blocks.push({ kind, text: clean, cells: [], emphasis });
      text = "";
      emphasis = new Set<string>();
      emphasisDepth = 0;
      kind = nextKind;
    };

    for (const token of (html ?? "").split(/(<[^>]*>)/)) {
      if (!token.startsWith("<")) {
        text += token;
        continue;
      }
      const tag = (/^<\s*(\/?)\s*([a-z0-9]+)/i).exec(token);
      if (!tag) continue;
      const closing = tag[1] === "/";
      const name = tag[2].toLowerCase();
      switch (name) {
        case "p":
        case "div":
        case "blockquote":
        case "h1":
        case "h2":
        case "h3":
        case "h4":
        case "h5":
        case "h6":
        case "ul":
        case "ol":
        case "table":
          if (cells === null) flush("para");
          break;
        case "br":
          if (cells === null) flush(kind);
          else text += " ";
          break;
        case "li":
          flush(closing ? "para" : "item");
          break;
        case "tr":
          if (!closing) {
            flush("para");
            cells = [];
            rowIsHeader = false;
          } else if (cells) {
            const rowCells = cells.map((cell) => ItemDescriptionSpells.normalizeText(cell).trim());
            if (rowCells.some((cell) => cell !== "")) {
              blocks.push({ kind: rowIsHeader ? "header" : "row", text: rowCells.join(" | "), cells: rowCells, emphasis });
            }
            cells = null;
            text = "";
            emphasis = new Set<string>();
            emphasisDepth = 0;
            kind = "para";
          }
          break;
        case "td":
        case "th":
          if (cells === null) break;
          if (!closing) {
            if (name === "th") rowIsHeader = true;
            cellStart = text.length;
          } else {
            cells.push(text.slice(cellStart));
            text += " ";
          }
          break;
        case "strong":
        case "b":
        case "em":
        case "i":
        case "a":
          if (!closing) {
            if (emphasisDepth === 0) emphasisStart = text.length;
            emphasisDepth += 1;
          } else if (emphasisDepth > 0) {
            emphasisDepth -= 1;
            if (emphasisDepth === 0) {
              const run = ItemDescriptionSpells.normalizeText(text.slice(emphasisStart)).trim().toLowerCase()
                .replace(/[.:,;]+$/, "");
              if (run !== "") emphasis.add(run);
            }
          }
          break;
        default:
          break;
      }
    }
    flush("para");
    return blocks;
  }

  /** A spell's name and the other spellings item text uses for it ("colour spray"), lowercased. */
  static spellings(spellName: string): string[] {
    const lower = spellName.toLowerCase().replace(/[\u2018\u2019]/g, "'");
    return [lower, ...Object.entries(ITEM_DESCRIPTION_SPELL_ALIASES).filter(([, spell]) => spell === lower).map(([alias]) => alias)];
  }

  static #matcher(spellNames: Iterable<string>): ISpellMatcher {
    const listed = ItemDescriptionSpells.#matcherByList.get(spellNames);
    if (listed) return listed;
    const byName = new Map<string, string>();
    for (const name of spellNames) {
      const bare = ItemDescriptionSpells.normalizeText(name).replace(/\s*\(Legacy\)\s*$/i, "").trim();
      const lower = bare.toLowerCase();
      if (bare.length < 3 || ITEM_DESCRIPTION_SPELL_IGNORED_NAMES.includes(lower)) continue;
      if (!byName.has(lower)) byName.set(lower, bare);
    }
    for (const [alias, spell] of Object.entries(ITEM_DESCRIPTION_SPELL_ALIASES)) {
      const canonical = byName.get(spell);
      if (canonical) byName.set(alias, canonical);
    }
    const key = [...byName.keys()].sort().join("\u0001");
    const cached = ItemDescriptionSpells.#matcherCache.get(key);
    if (cached) {
      ItemDescriptionSpells.#matcherByList.set(spellNames, cached);
      return cached;
    }
    const alternation = [...byName.keys()]
      .sort((a, b) => b.length - a.length)
      .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|");
    const regex = new RegExp(`(?<![\\w'-])(${alternation})(?![\\w'-])`, "gi");
    const matcher = { regex, byName };
    // the name list is the whole spells compendium, so one matcher serves every item of an import
    ItemDescriptionSpells.#matcherCache.clear();
    ItemDescriptionSpells.#matcherCache.set(key, matcher);
    ItemDescriptionSpells.#matcherByList.set(spellNames, matcher);
    return matcher;
  }

  /** Sentences of a paragraph; a colon ends the lead-in of an inline list but not the sentence. */
  static sentences(text: string): string[] {
    return text.split(/(?<=[.!?])\s+(?=["'(]?[A-Z0-9])/).map((sentence) => sentence.trim()).filter((sentence) => sentence !== "");
  }

  static #conditional = /\b(?:if|when|whenever|each time|every time|after|before|until|unless|once|the first time|as long as)\b/i;

  /**
   * The index just past the words that grant a cast, or -1. A grant offers the cast ("you can cast",
   * "can use it to cast", "expend 2 charges to cast", "the staff casts"), states it ("you cast Gate")
   * or gives the spell's effect ("as if you had cast", "you gain the effect of the haste spell").
   * A cast in a condition ("when you cast a spell"), a limit ("can't be used to cast it again"), a
   * past event ("has been used to cast") or by someone else ("as if they had cast") grants nothing.
   */
  static grantIndex(sentence: string): number {
    const found = [
      ItemDescriptionSpells.#castGrantIndex(sentence),
      ItemDescriptionSpells.#effectGrantIndex(sentence),
    ].filter((index) => index >= 0);
    return found.length > 0 ? Math.min(...found) : -1;
  }

  static #castGrantIndex(sentence: string): number {
    const castRegex = /\b(cast|casts)\b/gi;
    let match: RegExpExecArray | null;
    while ((match = castRegex.exec(sentence)) !== null) {
      const before = sentence.slice(0, match.index);
      const end = match.index + match[0].length;
      const clause = before.split(/[,;:]\s*(?=\S)/).pop() ?? before;
      if ((/\b(?:can't|cannot|can not|can no longer|won't|unable to)\b/i).test(clause)) continue;
      // the nearer of a condition and a "can" decides: "you can ... whenever you cast X" is a condition
      const modalIndex = Math.max(...[...clause.matchAll(/\b(?:can|may|could)\b/gi)].map((found) => found.index ?? -1), -1);
      const conditionIndex = Math.max(...[...clause.matchAll(new RegExp(ItemDescriptionSpells.#conditional.source, "gi"))].map((found) => found.index ?? -1), -1);
      const modal = modalIndex >= 0 && modalIndex > conditionIndex
        && !(/\b(?:if|when|whenever|unless)\s+(?:you|it|they)\s+(?:\w+\s+)?(?:can|could)\b/i).test(clause);
      if ((/\bas if\s+(?:(?:you|it)(?:'d|\s+had|\s+have)?\s+)?$/i).test(before)) return end;
      if ((/\bas if\s+\w+/i).test(clause)) continue;
      if (conditionIndex >= 0 && !modal) continue;
      if ((/\b(?:has|have|had|was|were|is|are|been|being)\s+(?:\w+\s+)?(?:used\s+to\s+)?$/i).test(before)) continue;
      if (modal || (conditionIndex < 0 && (/\bto\s+$/i).test(before))) return end;
      if (match[1].toLowerCase() === "cast" && (/\b(?:you|it)\s+(?:also\s+|instead\s+|then\s+)?$/i).test(before)) return end;
      // "the orb casts suggestion on you": the item casting at its bearer grants no cast
      if (match[1].toLowerCase() === "casts" && (/^\s+(?:\S+\s+){1,4}on you\b/i).test(sentence.slice(end))) continue;
      // "the cube casts", "Blackrazor casts": the item casting for you, not another creature
      if (match[1].toLowerCase() === "casts"
        && (/\b(?:it|the (?!creature|target|caster|attacker|enemy|ally|opponent|monster|fiend|undead|dragon)[a-z]+|[A-Z][a-z]+)\s+$/).test(before)) return end;
    }
    return -1;
  }

  static #effectGrantIndex(sentence: string): number {
    const found = (/\b(?:(?:gain|gains|have|has|with|duplicat\w*)|(?:you(?:'re|\s+are)?|are)\s+(always\s+)?under)\s+the\s+(?:"[^"]+"\s+)?effects?\s+of\s+(?=(?:the|a|an)\s)/i).exec(sentence);
    // "you are always under the effects of the X spell", "while wearing this armor, you are under
    // the effects of" is a lasting cast; "after eating it, you are under the effects of" is the
    // item's own one-off effect
    // "while you are under the effect of the X spell, you ..." is a condition, not a grant
    const before = found ? sentence.slice(0, found.index) : "";
    const lasting = !found || !(/\bunder\b/i).test(found[0]) || Boolean(found[1])
      || ((/\bwhile\b/i).test(before) && !(/\bwhile\s+$/i).test(before));
    const effect = lasting ? found : null;
    const beforeEffect = effect ? sentence.slice(0, effect.index) : "";
    // "that creature also gains the effects of the bless spell": another creature's benefit, no cast
    const otherCreature = (/\b(?:that|the|another|each|a|one)\s+(?:other\s+)?(?:creature|target|ally)\s+(?:also\s+)?$/i).test(beforeEffect);
    if (effect && !otherCreature && !(/\b(?:can't|cannot|immune|end|ends|dispel)\b/i).test(beforeEffect)) {
      return effect.index + effect[0].length;
    }
    // "you can command it to emanate light equivalent to that of the Light or Daylight spell", "you
    // can speak its command word and cause it to emanate the light or daylight spell"
    const equivalent = (/\b(?:equivalent to (?:that of )?the|emanate the)\s+(?=(?:\S+\s+){0,5}spells?\b)/i).exec(sentence);
    if (equivalent && (/\b(?:you|it) (?:can|may)\b/i).test(sentence.slice(0, equivalent.index))) {
      return equivalent.index + equivalent[0].length;
    }
    // "This ammunition creates a unique grease spell (save DC 15) at the point of impact"
    const creates = (/\b(?:creates?|produces?) an? (?:unique |special )?(?=(?:\S+\s+){1,4}spell\b)/i).exec(sentence);
    if (creates) return creates.index + creates[0].length;
    // "you know the guidance cantrip, which is a wizard spell for you": cast at will from the item
    const knows = (/\byou (?:also )?know the (?=(?:\S+\s+){1,4}cantrip\b)/i).exec(sentence);
    if (knows) return knows.index + knows[0].length;
    const asWith = (/\bas with the\s+(?=(?:\S+\s+){0,4}spell\b)/i).exec(sentence);
    if (asWith && (/\bexpend|\bas an? (?:magic |bonus )?action\b|\buse an action\b/i).test(sentence)) {
      return asWith.index + asWith[0].length;
    }
    return -1;
  }

  /**
   * Charges, DC and cast level a stretch of text gives a spell. `atWill` reads "at will" as free,
   * only for the words around a whole sentence's names and after the last name of a separate cast:
   * between two names it frees neither ("the light cantrip at will, and ... color spray once per
   * day" does not free color spray).
   */
  static attributes(text: string, { atWill = false }: { atWill?: boolean } = {}): ISpellAttributes {
    const count = ItemDescriptionSpells.#countPattern;
    const result: ISpellAttributes = { charges: null, maxCharges: null, dc: null, attack: null, castAtLevel: null };
    const noMore = new RegExp(`\\bno more than ${count} (?:of its )?charges?\\b`, "i").exec(text);
    const range = new RegExp(`\\b${count} or more (?:of (?:its|their|the \\w+'s) )?charges?\\b`, "i").exec(text);
    // "expend a charge", "expend 1 of its 10 charges"
    const fixed = new RegExp(`\\b(?:expend(?:s|ing)?|spend(?:s|ing)?|use|using|costs?|for)\\s+(an?|${count.slice(1, -1)})\\s+(?:of (?:its|their|the \\w+'s) (?:\\d+ )?)?charges?\\b`, "i").exec(text)
      ?? new RegExp(`\\(\\s*(?:[^()]*?,\\s*)?${count}\\s+charges?\\b`, "i").exec(text)
      // "(maximum of 4 charges)" is a cap and "has 7 charges" the item's pool, not a cost
      ?? new RegExp(`(?<!\\b(?:maximum(?: of)?|has|have|holds?|starts with|gains?|regains?))(?:^|[\\s,;-])${count}\\s+charges?\\b`, "i").exec(text);
    const anyNumber = (/\bany number of (?:its |their )?charges\b/i).test(text);
    // "(1 charge per spell level, up to 3rd)", "(..., up to 6 charges)": 1 charge, scaling a charge a
    // level to the cap. Every item worded this way casts a 1st-level spell, so a level cap and a
    // charge cap are the same number; a larger rate per level reads as a fixed cost, since the cast's
    // scaling adds one charge a step.
    const perLevel = (/\b(?:1|one) charge per (?:spell )?level(?: of the spell)?(?:,? up to (?:level )?(\d+)(?:st|nd|rd|th)?(?:\s*charges?)?\b)?/i).exec(text);
    const free = (/^\W*(?:no charges?|0 charges?|free\b(?!\s+(?:of|from)\b))/i).test(text.replace(/^[^(]*\(/, ""))
      || (/\bwithout (?:using|expending) (?:a |any )?(?:of (?:its|their) )?charges?\b|\bat no cost\b/i).test(text)
      // "you are always under the effect of the X spell": a lasting benefit, never spent
      || (/\balways under the effects? of\b/i).test(text);
    // "(maximum of 4 charges)", "(maximum 4 for a level 4 spell)" caps an open cost; without it the
    // item's charges do
    const maximum = new RegExp(`\\bmaximum (?:of )?${count} (?:charges?\\b|for a level\\b)`, "i").exec(text);
    const openMax = maximum ? ItemDescriptionSpells.#count(maximum[1]) : Number.POSITIVE_INFINITY;
    if (free) {
      result.charges = 0;
    } else if (anyNumber) {
      result.charges = 1;
      result.maxCharges = openMax;
    } else if (noMore) {
      result.charges = 1;
      result.maxCharges = ItemDescriptionSpells.#count(noMore[1]);
    } else if (perLevel) {
      result.charges = 1;
      result.maxCharges = perLevel[1] ? Number(perLevel[1]) : openMax;
    } else if (fixed && !range) {
      result.charges = (/^an?$/i).test(fixed[1]) ? 1 : ItemDescriptionSpells.#count(fixed[1]);
    } else if (range) {
      // "1 or more of its charges": up to all the item holds, which only the item knows
      result.charges = ItemDescriptionSpells.#count(range[1]);
      result.maxCharges = openMax;
    } else if (atWill && (/\bat will\b/i).test(text)) {
      result.charges = 0;
    }
    // a cap with no cost of its own ("Cure Wounds (maximum of 4 charges)") bounds the open cost the
    // sentence gives the spell (see #merge)
    if (result.maxCharges === null && maximum) result.maxCharges = openMax;

    const dc = (/\b(?:spell\s+)?(?:save\s+)?DC\s*(?:of\s*)?(\d+)\b/i).exec(text);
    if (dc) result.dc = Number(dc[1]);
    const attack = ItemDescriptionSpells.#attackBonus(text);
    if (attack !== null) result.attack = attack;

    const level = (/\b(\d)(?:st|nd|rd|th)[- ]level version\b/i).exec(text)
      ?? (/\bas an? (\d)(?:st|nd|rd|th)[- ]level spell\b/i).exec(text)
      ?? (/\bat (\d)(?:st|nd|rd|th)[- ]level\b/i).exec(text)
      ?? (/\blevel (\d) version\b/i).exec(text)
      ?? (/\bas a level (\d) spell\b/i).exec(text)
      ?? (/\bat level (\d)\b/i).exec(text)
      ?? (/\(level (\d)\)/i).exec(text)
      ?? (/\((?:[^()]*?,\s*)?(\d)(?:st|nd|rd|th)[- ]level\b/i).exec(text);
    if (level) result.castAtLevel = Number(level[1]);
    return result;
  }

  /**
   * A fixed spell attack bonus the item prints ("spell attack bonus +13", "using an attack bonus of
   * +5", "+9 attack bonus", "+11 to hit", "spell attack +8"). "A +1 bonus to spell attack rolls"
   * adds to the caster's own and is not one, nor is "+7 to hit or your spellcasting attack modifier,
   * whichever is higher".
   */
  static #attackBonus(text: string): number | null {
    const attack = (/\battack bonus (?:of |is |with it is )?\+(\d+)\b|\+(\d+) (?:spell )?attack bonus\b|\+(\d+) to hit\b(?!\s+or\b)|\bspell attack \+(\d+)\b(?!\s+(?:to hit\s+)?or\b)/i).exec(text);
    if (!attack) return null;
    return Number(attack[1] ?? attack[2] ?? attack[3] ?? attack[4]);
  }

  /**
   * The cost a table's charge cell gives: a bare count ("3"), or a cost in words ("1 charge per spell
   * level (maximum 4 for a level 4 spell)").
   */
  static #cellCost(cell: string | undefined): Pick<ISpellAttributes, "charges" | "maxCharges"> | null {
    if (cell === undefined) return null;
    const worded = ItemDescriptionSpells.attributes(cell);
    if (worded.charges !== null) return { charges: worded.charges, maxCharges: worded.maxCharges };
    const bare = (/^\s*(\d+)/).exec(cell);
    return bare ? { charges: Number(bare[1]), maxCharges: null } : null;
  }

  static #merge(local: ISpellAttributes, shared: ISpellAttributes): ISpellAttributes {
    return {
      charges: local.charges ?? shared.charges,
      maxCharges: ItemDescriptionSpells.#mergeMaxCharges(local, shared),
      dc: local.dc ?? shared.dc,
      attack: local.attack ?? shared.attack,
      castAtLevel: local.castAtLevel ?? shared.castAtLevel,
    };
  }

  /**
   * The upper bound of a merged cost. A local cost keeps its own bound, except that a finite shared
   * cap ("..., up to a maximum of 4 charges") bounds a local open one ("1 or more of its charges");
   * a local cap alone ("(maximum of 4 charges)") bounds only a shared open cost.
   */
  static #mergeMaxCharges(local: ISpellAttributes, shared: ISpellAttributes): number | null {
    if (local.charges !== null) {
      const sharedCap = shared.maxCharges !== null && Number.isFinite(shared.maxCharges) && shared.maxCharges >= local.charges;
      return local.maxCharges === Number.POSITIVE_INFINITY && sharedCap ? shared.maxCharges : local.maxCharges;
    }
    return local.maxCharges !== null && shared.maxCharges !== null ? local.maxCharges : shared.maxCharges;
  }

  /** Whether the words between two names only continue a list: ", ", " or ", ", and ". */
  static #continuesList(between: string): boolean {
    return (/^\s*(?:[,;•]\s*)?(?:(?:or|and|either)\s+)?$/i).test(between) && (/[,;•]|\bor\b|\band\b/i).test(between);
  }

  /**
   * Spell names in a stretch of text from `from` on. A bare one-word name counts only when
   * capitalised mid-sentence (and not also a rules term), emphasised, written as "the X spell",
   * right after "cast", continuing a list of names, or when `loose` (a list entry); a lowercase name
   * of several words also after a list separator.
   */
  static #findNames(
    text: string, matcher: ISpellMatcher, block: IDescriptionBlock, { from = 0, loose = false, itemName = "" } = {},
  ): IFoundName[] {
    const found: IFoundName[] = [];
    const itemRanges: [number, number][] = [];
    if (itemName) {
      const itemRegex = new RegExp(itemName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      let itemMatch: RegExpExecArray | null;
      while ((itemMatch = itemRegex.exec(text)) !== null) itemRanges.push([itemMatch.index, itemMatch.index + itemMatch[0].length]);
    }
    matcher.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = matcher.regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (start < from) continue;
      if (itemRanges.some(([low, high]) => start < high && end > low)) continue;
      const lower = match[0].toLowerCase();
      const name = matcher.byName.get(lower);
      if (!name) continue;
      const after = text.slice(end);
      const before = text.slice(0, start);
      // "spell scroll", "a spell slot": the word belongs to another noun
      if ((/^\s+(?:scrolls?|slots?)\b/i).test(after)) continue;
      // "cast fireball from the shield": the item, not the spell
      if ((/(?<!\bas )\b(?:from|with|using|through)\s+(?:the|this|its|your)\s+$/i).test(before)) continue;
      // "Divination and Enchantment spells": a school, not the spell
      if (!name.includes(" ") && (/^(?:\s+(?:and|or)\s+[A-Z]\w+)?\s+spells\b/).test(after)) continue;
      const previous = found[found.length - 1];
      const previousEnd = previous ? previous.end + previous.own.length : -1;
      const continues = previous !== undefined && start >= previousEnd
        && ItemDescriptionSpells.#continuesList(text.slice(previousEnd, start));
      const capitalised = (/^[A-Z]/).test(match[0]) && !(/(?:^|[.!?]\s+)$/).test(before)
        && !ITEM_DESCRIPTION_SPELL_RULE_TERMS.includes(lower);
      // "the child of light and darkness spell": words inside a longer name the compendium lacks, not
      // a name after one that ends in "of" ("circle of death or dominate monster")
      const inner = (/\bof\s+(?:[\w']+\s+(?:and|or)\s+)?$/i).exec(before);
      if (inner && inner.index >= previousEnd && !capitalised && !block.emphasis.has(lower)) continue;
      const own = ItemDescriptionSpells.#ownParenthetical(text, end);
      const strong = loose
        || capitalised
        || continues
        || block.emphasis.has(lower)
        || (/^\s+(?:spell|cantrip)\b/i).test(after)
        // "the light or daylight spell": the pair shares the one "spell"
        || (/^\s+(?:or|and)\s+[\w']+(?:\s+[\w']+)?\s+spell\b/i).test(after)
        || (/\bcast(?:s|ing)?\s+(?:the\s+|either\s+|an?\s+)?$/i).test(before)
        // "Fly (3 charges)": a cost or DC of its own marks a spell
        || (/\bcharges?\b|\bDC\b|\blevel\b/i).test(own.text);
      if (!strong && (!name.includes(" ") || !(/(?:,|\bor|\band|\beither|:|•)\s+$/i).test(before))) continue;
      found.push({ name, start, end, own });
    }
    return found;
  }

  /** The text of a spell's own parenthetical, right after its name: "fireball (3 charges)". */
  static #ownParenthetical(text: string, end: number): { text: string; length: number } {
    const after = (/^\s*(?:spell\s*)?\(([^()]*)\)/i).exec(text.slice(end));
    return after ? { text: after[1], length: after[0].length } : { text: "", length: 0 };
  }

  static #withoutParentheticals(text: string): string {
    return text.replace(/\([^()]*\)/g, " ");
  }

  /**
   * Attributes a sentence gives every spell it names: the words before the first name and after
   * the last, plus a parenthetical that says it covers them all ("save DC 21 for each"). Words
   * between two names belong to the later one ("1 charge to cast fireball or 2 charges to cast wall
   * of fire").
   */
  static #sharedAttributes(text: string, names: IFoundName[]): ISpellAttributes {
    if (names.length === 0) return ItemDescriptionSpells.attributes(text);
    const last = names[names.length - 1];
    const covering = names
      .filter((found) => (/\b(?:each|both|all|either)\b/i).test(found.own.text))
      .map((found) => `(${found.own.text})`);
    const tail = text.slice(last.end + last.own.length);
    const separate = ItemDescriptionSpells.#separateCasts(text, names);
    if (separate) covering.push(...(tail.match(/\([^()]*\b(?:each|both|all|either)\b[^()]*\)/gi) ?? []));
    const shared = [
      text.slice(0, names[0].start),
      ...covering,
      separate ? "" : tail,
    ].join(" ");
    return ItemDescriptionSpells.attributes(shared, { atWill: true });
  }

  /**
   * The sentence without a later cast clause after its last name ("... from it or to expend 1 or
   * more of its charges to cast one of the following spells"), cut at the first "or", "and" or
   * comma before that cast. The sentence as it is when no other cast follows.
   */
  static #withoutLaterCast(text: string, names: IFoundName[]): string {
    if (names.length === 0) return text;
    const last = names[names.length - 1];
    const tailStart = last.end + last.own.length;
    const tail = text.slice(tailStart);
    const laterCast = (/\bcast\b/i).exec(tail);
    if (!laterCast) return text;
    const cut = tail.slice(0, laterCast.index).search(/\s(?:or|and)\s|[,;]/i);
    return cut < 0 ? text : text.slice(0, tailStart + cut);
  }

  /**
   * The first of the names a bare-name list runs through to `index`: "levitate or fly" from fly
   * gives levitate's index.
   */
  static #listStart(text: string, names: IFoundName[], index: number): number {
    let start = index;
    while (start > 0) {
      const previous = names[start - 1];
      if (previous.own.length !== 0) break;
      if (!ItemDescriptionSpells.#continuesList(text.slice(previous.end, names[start].start))) break;
      start -= 1;
    }
    return start;
  }

  static #chargesOnly(attributes: ISpellAttributes): Pick<ISpellAttributes, "charges" | "maxCharges"> {
    return { charges: attributes.charges, maxCharges: attributes.maxCharges };
  }

  /**
   * Whether a sentence casts its spells in separate clauses ("cast the Light cantrip ..., and you
   * may cast Colour Spray at 1st level"), so the words after the last name are that spell's alone.
   */
  static #separateCasts(text: string, names: IFoundName[]): boolean {
    return names.slice(1).some((found, index) => (/\bcast\b/i).test(text.slice(names[index].end, found.start)));
  }

  /**
   * Each name's own attributes: its parenthetical (its first option, when it offers two: "3
   * charges, or 6 charges to cast at 6th level"), and the words between it and the name before. A
   * name that only continues a list of bare names ("Alter Self, Mirror Image, or Shatter") takes the
   * attributes of the name before it.
   */
  static #localAttributes(text: string, names: IFoundName[], index: number, from: number): ISpellAttributes {
    const found = names[index];
    const own = found.own.text.split(/[,;]\s*or\b/i)[0];
    const ownAttributes = ItemDescriptionSpells.attributes(own === "" ? "" : `(${own})`);
    if (index > 0) {
      const previous = names[index - 1];
      const between = text.slice(previous.end + previous.own.length, found.start);
      // only a bare name passes its cost on: "fireball (7th-level version, 7 charges), flaming
      // sphere (2 charges)" gives each its own
      if (previous.own.length === 0 && ItemDescriptionSpells.#continuesList(between)) {
        return ItemDescriptionSpells.#merge(ownAttributes, ItemDescriptionSpells.#localAttributes(text, names, index - 1, from));
      }
    }
    const segmentStart = index === 0 ? from : names[index - 1].end + names[index - 1].own.length;
    const segment = ItemDescriptionSpells.#withoutParentheticals(text.slice(segmentStart, found.start));
    return ItemDescriptionSpells.#merge(ownAttributes, ItemDescriptionSpells.attributes(segment));
  }

  /**
   * The run of spell names a list entry starts with: "burning hands (1 charge), fireball (3
   * charges), or wall of fire (4 charges)", "Fount of Moonlight or Moonbeam (save DC 17)". The
   * entry may open with a label ("Winter.", "2 charges:"), whose cost and DC cover the run, and
   * stops at the first words that are not a name. A `strict` entry (a table cell) is only names:
   * "Overgrow an existing road" is prose that happens to start with a spell name.
   */
  static #listRun(
    text: string, matcher: ISpellMatcher, block: IDescriptionBlock, itemName: string, strict = false,
  ): { text: string; names: IFoundName[]; label: ISpellAttributes | null } {
    let entry = ItemDescriptionSpells.#listEntryText(text.replace(/^[\s•*-]+/, ""));
    const none = { text: entry, names: [], label: null };
    const names = ItemDescriptionSpells.#findNames(entry, matcher, block, { loose: true, itemName });
    if (names.length === 0) return none;
    let label: ISpellAttributes | null = null;
    if (names[0].start >= 3) {
      const labelMatch = (/^[^.:]{1,40}[.:]\s+/).exec(entry);
      if (!labelMatch || names[0].start !== labelMatch[0].length) return none;
      label = ItemDescriptionSpells.attributes(labelMatch[0]);
    }
    const run = [names[0]];
    for (const found of names.slice(1)) {
      const previous = run[run.length - 1];
      // a word inside the previous name's parenthetical ("(1 charge)") is not the next name
      if (found.start < previous.end + previous.own.length) continue;
      const between = entry.slice(previous.end + previous.own.length, found.start);
      // an entry that is no spell ("flesh to ice (3 charges; as flesh to stone ...)") is passed
      // over, along with any spell its parenthetical names
      if ((/^\s*[,;]\s*(?:(?:or|and)\s+)?[a-z][a-z' ]{1,40}\s*\([^()]*$/i).test(between)) continue;
      const separator = /^\s*(?:[,;•]\s*)?(?:(?:or|and|either)\s+)?$/i;
      const pastEntry = /^\s*[,;]\s*(?:(?:or|and)\s+)?[a-z][a-z' ]{1,40}\s*\([^()]*\)\s*[,;]\s*(?:(?:or|and)\s+)?$/i;
      if (!separator.test(between) && !pastEntry.test(between)) break;
      run.push(found);
    }
    const runEnd = run[run.length - 1].end + run[run.length - 1].own.length;
    if (strict && !(/^\s*(?:$|[(,;:.-])/).test(entry.slice(runEnd))) return none;
    entry = entry.slice(0, runEnd);
    return { text: entry, names: run, label };
  }

  /**
   * A list entry's text with the same length (so name offsets hold): a footnote mark after a name
   * ("cloak of shadow* (1 charge)", "mireball * (3 charges)") is dropped, and "animate dead as a 5th-level spell" is written
   * as the name's own parenthetical.
   */
  static #listEntryText(text: string): string {
    return text
      .replace(/(\w)(\s?)\*(?=[\s(,;.]|$)/g, "$1$2 ")
      .replace(/\bas an? (\d)(st|nd|rd|th)[- ]level spell\b/gi, (match, level, suffix) => {
        const inner = `(${level}${suffix}-level spell`;
        return `${inner}${" ".repeat(Math.max(0, match.length - inner.length - 1))})`;
      });
  }

  /**
   * The spells the description says the item casts, in the order the text names them.
   */
  static parse(html: string, { spellNames, itemName = "" }: IItemDescriptionSpellOptions): IItemDescriptionSpell[] {
    const matcher = ItemDescriptionSpells.#matcher(spellNames);
    if (matcher.byName.size === 0) return [];
    const blocks = ItemDescriptionSpells.blocks(html);
    const results = new Map<string, IItemDescriptionSpell>();
    const add = (name: string, attributes: ISpellAttributes, source: IItemDescriptionSpell["source"], text: string) => {
      if (results.has(name)) return;
      results.set(name, { name, ...attributes, source, text });
    };
    const normalisedItemName = ItemDescriptionSpells.normalizeText(itemName).trim();
    // "Spells cast from the ring have a save DC of 17."
    const itemDC = (/\bspells? (?:cast )?(?:from|with|using|through) (?:the|this|its) [\w' ]{1,30}? (?:have|has|use|uses) (?:a |the )?(?:spell )?save DC (?:of )?(\d+)/i)
      .exec(blocks.map((block) => block.text).join(" "));
    const addRun = (text: string, block: IDescriptionBlock, shared: ISpellAttributes, source: IItemDescriptionSpell["source"]): boolean => {
      const run = ItemDescriptionSpells.#listRun(text, matcher, block, normalisedItemName);
      const runShared = run.label ? ItemDescriptionSpells.#merge(run.label, shared) : shared;
      run.names.forEach((found, index) => {
        const local = ItemDescriptionSpells.#localAttributes(run.text, run.names, index, 0);
        add(found.name, ItemDescriptionSpells.#merge(local, runShared), source, run.text);
      });
      return run.names.length > 0;
    };

    for (let index = 0; index < blocks.length; index++) {
      const block = blocks[index];
      if (block.kind !== "para" && block.kind !== "item") continue;
      const sentences = ItemDescriptionSpells.sentences(block.text);
      for (let sentenceIndex = 0; sentenceIndex < sentences.length; sentenceIndex++) {
        const sentence = sentences[sentenceIndex];
        const castEnd = ItemDescriptionSpells.grantIndex(sentence);
        if (castEnd < 0) continue;
        const colon = sentence.indexOf(":", castEnd);
        const lead = colon >= 0 ? sentence.slice(0, colon) : sentence;
        const names = ItemDescriptionSpells.#findNames(lead, matcher, block, { from: castEnd, itemName: normalisedItemName });
        const shared = ItemDescriptionSpells.#sharedAttributes(lead, names);
        if (shared.dc === null && itemDC) shared.dc = Number(itemDC[1]);
        // "The table indicates how many charges you must expend to cast the spell, which has a save DC
        // of 18."
        const nextSentence = sentences[sentenceIndex + 1] ?? "";
        // "The spell is cast at level 5 (save DC 17, +9 attack bonus)"
        for (const later of sentences.slice(sentenceIndex + 1, sentenceIndex + 4)) {
          if (ItemDescriptionSpells.grantIndex(later) >= 0 && (/\bfrom\b/i).test(later)) break;
          if (!(/\b(?:the|these|this|each) spells?\b/i).test(later)) continue;
          const laterDC = (/\b(?:spell\s+)?(?:save\s+)?DC\s*(?:of\s*)?(\d+)\b/i).exec(later);
          if (laterDC && shared.dc === null) shared.dc = Number(laterDC[1]);
          const laterAttack = ItemDescriptionSpells.#attackBonus(later);
          if (laterAttack !== null && shared.attack === null) shared.attack = laterAttack;
          const laterLevel = (/\bthe spells? (?:is|are) cast at (?:level (\d)|(\d)(?:st|nd|rd|th)[- ]level)\b/i).exec(later);
          if (laterLevel && shared.castAtLevel === null) shared.castAtLevel = Number(laterLevel[1] ?? laterLevel[2]);
        }
        // the next sentence often finishes the cost and level ("For 1 charge, you cast the 3rd-level
        // version of the spell"), unless it names a spell of its own ("For 2 charges, you can cast
        // daylight")
        const forCost = new RegExp(`^\\s*For ${ItemDescriptionSpells.#countPattern} charges?\\b`, "i").exec(nextSentence);
        const forThisCast = forCost !== null && names.length > 0
          && ItemDescriptionSpells.#findNames(nextSentence, matcher, block, { itemName: normalisedItemName }).length === 0;
        const nextSentenceCharges = forThisCast ? ItemDescriptionSpells.#count(forCost[1]) : null;
        if (shared.charges === null) shared.charges = nextSentenceCharges;
        // "the 1st-level version" raises nothing
        const nextLevel = forThisCast ? ItemDescriptionSpells.attributes(nextSentence).castAtLevel : null;
        if (nextLevel !== null && nextLevel > 1 && shared.castAtLevel === null) shared.castAtLevel = nextLevel;
        // "cast Tasha's hideous laughter from it or to expend 1 or more of its charges to cast one of
        // the following": the charges after the last name belong to the second cast's list
        const ownLead = ItemDescriptionSpells.#withoutLaterCast(lead, names);
        // the next sentence's cost is still the names' own
        const ownCharges = ItemDescriptionSpells.#chargesOnly(ItemDescriptionSpells.#sharedAttributes(ownLead, names));
        const nameShared = ownLead === lead
          ? shared
          : { ...shared, ...(ownCharges.charges === null && nextSentenceCharges !== null ? { charges: nextSentenceCharges, maxCharges: null } : ownCharges) };
        // in separate casts, the words after the last name belong to its own cast clause: that name
        // and the bare names listed with it ("cast the levitate or fly spell on yourself at will")
        const separate = names.length > 0 && ItemDescriptionSpells.#separateCasts(lead, names);
        const lastTail = separate
          ? ItemDescriptionSpells.attributes(ownLead.slice(names[names.length - 1].end + names[names.length - 1].own.length), { atWill: true })
          : null;
        const lastClauseStart = separate ? ItemDescriptionSpells.#listStart(lead, names, names.length - 1) : names.length;
        names.forEach((found, nameIndex) => {
          let local = ItemDescriptionSpells.#localAttributes(lead, names, nameIndex, 0);
          if (lastTail && nameIndex >= lastClauseStart) local = ItemDescriptionSpells.#merge(local, lastTail);
          add(found.name, ItemDescriptionSpells.#merge(local, nameShared), "sentence", sentence);
        });

        const explicitList = (/\bthe following (?:spells?|table|list)\b|\bone of the following\b|\b(?:on|from) the (?:following )?table\b/i).test(sentence);
        const leadsList = explicitList || (names.length === 0 && (colon >= 0 || (/\bspells\b|\ba spell\b|\bwhich spell\b|\btable\b/i).test(sentence)));
        if (!leadsList) continue;
        // an inline list after the colon is the list; a later "the following benefits:" is not
        if (colon >= 0 && addRun(sentence.slice(colon + 1), block, shared, "list")) continue;

        // the list, table or run of list paragraphs after the lead-in, past at most two others
        let cursor = index + 1;
        let skipped = 0;
        let consumed = false;
        let chargeColumn = -1;
        let headed = false;
        for (; cursor < blocks.length; cursor++) {
          const entry = blocks[cursor];
          if (entry.kind === "header") {
            headed = true;
            chargeColumn = entry.cells.findIndex((cell) => (/\bcharges?\b/i).test(cell));
            continue;
          }
          if (entry.kind === "para") {
            if (addRun(entry.text, entry, shared, "list")) {
              consumed = true;
              continue;
            }
            if (consumed || skipped >= 2) break;
            skipped += 1;
            continue;
          }
          if (entry.kind === "item") {
            if (addRun(entry.text, entry, shared, "list")) consumed = true;
            continue;
          }
          // a table row: the spells open one cell ("Chain Lightning (3 charges), Feather Fall (0
          // charges)") and the cost is in their parentheticals, the charge column or, in a table
          // without headings, the first bare number
          let row: { text: string; names: IFoundName[]; label: ISpellAttributes | null } | null = null;
          let rowCell = -1;
          for (let cellIndex = 0; cellIndex < entry.cells.length && !row; cellIndex++) {
            const cellRun = ItemDescriptionSpells.#listRun(entry.cells[cellIndex], matcher, entry, normalisedItemName, true);
            if (cellRun.names.length > 0 && cellRun.names[0].start < 3) {
              row = cellRun;
              rowCell = cellIndex;
            }
          }
          if (!row) continue;
          consumed = true;
          const costCell = chargeColumn >= 0 && chargeColumn !== rowCell
            ? entry.cells[chargeColumn]
            : headed ? undefined : entry.cells.find((cell, cellIndex) => cellIndex !== rowCell && (/^\s*\d+\s*(?:charges?)?\s*$/i).test(cell));
          const cost = ItemDescriptionSpells.#cellCost(costCell);
          const rowNames = row.names;
          const rowText = row.text;
          rowNames.forEach((found, nameIndex) => {
            const local = ItemDescriptionSpells.#localAttributes(rowText, rowNames, nameIndex, 0);
            if (local.charges === null && cost) Object.assign(local, cost);
            add(found.name, ItemDescriptionSpells.#merge(local, shared), "table", entry.text);
          });
        }
      }
    }

    // a table with a Spell column and a charge column is a cast list even when no sentence leads
    // into it (Cube of Force's faces); a spell a lead-in already read keeps that reading
    let spellColumn = -1;
    let costColumn = -1;
    for (const block of blocks) {
      if (block.kind === "header") {
        costColumn = block.cells.findIndex((cell) => (/\bcharges?\b/i).test(cell));
        spellColumn = costColumn < 0 ? -1 : block.cells.findIndex((cell) => (/^\s*spells?\s*$/i).test(cell));
        continue;
      }
      if (block.kind !== "row") {
        spellColumn = -1;
        continue;
      }
      if (spellColumn < 0 || !block.cells[spellColumn]) continue;
      const run = ItemDescriptionSpells.#listRun(block.cells[spellColumn], matcher, block, normalisedItemName, true);
      if (run.names.length === 0 || run.names[0].start >= 3) continue;
      const cost = ItemDescriptionSpells.#cellCost(block.cells[costColumn]);
      const shared: ISpellAttributes = { charges: null, maxCharges: null, dc: itemDC ? Number(itemDC[1]) : null, attack: null, castAtLevel: null };
      run.names.forEach((found, nameIndex) => {
        const local = ItemDescriptionSpells.#localAttributes(run.text, run.names, nameIndex, 0);
        if (local.charges === null && cost) Object.assign(local, cost);
        add(found.name, ItemDescriptionSpells.#merge(local, shared), "table", block.text);
      });
    }
    return [...results.values()];
  }

}
