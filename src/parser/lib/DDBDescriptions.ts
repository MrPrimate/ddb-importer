import logger from "../../lib/Logger";
import utils from "../../lib/Utils";
import { DICTIONARY } from "../../config/_module";
import SystemHelpers from "../../lib/SystemHelpers";
import AutoEffects from "../enrichers/effects/AutoEffects";

/** A description section label found in a DDB description or snippet. */
interface ISectionMarker {
  /** index just past the label, where the section's rules text starts */
  end: number;
  /** index the previous section ends at: the label, or the block/blank line opening it */
  boundaryStart: number;
  /** the block tag opening the label's block, restored onto an extracted fragment */
  blockOpen: string | null;
  blockTag: string | null;
  /** heading (3) > strong/b (2) > em/i/u (1); a section ends at an equal or stronger label */
  rank: number;
  /** normalized label text */
  name: string;
  /** the label as DDB wrote it, for naming a generated activity */
  rawLabel: string;
}

export default class DDBDescriptions {

  static DEFAULT_DURATION_SECONDS = 60;

  /**
   * Normalize a section label or activity name for comparison: strip tags,
   * decode common entities, collapse whitespace, drop trailing punctuation and
   * lowercase. A regex tag strip is used instead of a DOM round-trip so this
   * stays usable in DOM-less environments; numeric entities and &nbsp; are
   * decoded here because they fall outside utils.nameString's short list.
   */
  static normalizeSectionLabel(value: string): string {
    const stripped = value
      .replace(/<[^>]*>/g, "")
      .replace(/&#(\d+);/g, (_match, dec: string) => String.fromCodePoint(Number(dec)))
      .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&nbsp;/gi, " ");
    return utils.nameString(stripped)
      .replace(/\s+/g, " ")
      .replace(/[.:;!?]+$/g, "")
      .trim()
      .toLowerCase();
  }

  static #BLOCK_MARKUP_REGEX = /<(?:p|div|ul|ol|table|li|blockquote|h[1-6])\b/i;

  static #INLINE_EMPHASIS_REGEX = /<(?:strong|b|em|i|u)\b/i;

  // Words that may stay lowercase inside a Title Case section label.
  static #LABEL_MINOR_WORDS = new Set([
    "a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "into", "nor", "of", "on",
    "or", "the", "to", "up", "with",
  ]);

  /**
   * Does this phrase look like a DDB section label rather than an ordinary sentence?
   * DDB writes the handful of unemphasised snippet subsections as a short Title Case
   * phrase followed by a period, so "Bolstering Treats." is a label while
   * "You gain proficiency with Cook's Utensils." is not.
   */
  static #isSectionLabel(label: string): boolean {
    const words = label.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0 || words.length > 8) return false;
    return words.every((word, index) => {
      const stripped = word.replace(/^[^\p{L}\p{N}]+/u, "");
      if (!stripped) return false;
      if (index > 0 && DDBDescriptions.#LABEL_MINOR_WORDS.has(stripped.toLowerCase())) return true;
      return (/^[\p{Lu}\p{N}]/u).test(stripped);
    });
  }

  /**
   * Rebuild the paragraph structure of a DDB snippet. Snippets are inline html - bold
   * section labels, but no block tags - whose paragraph breaks are literal blank lines
   * and whose line breaks are single newlines. Dropped straight into an HTMLField those
   * collapse and the whole snippet renders as one run-on block. The ~1% of snippets that
   * already carry block markup are returned untouched.
   *
   * Blocks are joined with a newline rather than butted together so that a tag-stripped
   * comparison (utils.stringKindaEqual, normalizeSectionLabel) still yields the same
   * words as the raw source.
   */
  static snippetToHtml(text: string): string {
    if (!text?.trim()) return text;
    if (DDBDescriptions.#BLOCK_MARKUP_REGEX.test(text)) return text;

    const blocks = text
      .replace(/\r\n?/g, "\n")
      .split(/\n[ \t]*\n+/)
      .map((block) => block.trim())
      .filter((block) => block !== "");
    if (blocks.length === 0) return text;

    return blocks
      .map((block) => {
        const lines = block.split(/\n[ \t]*/).map((line) => DDBDescriptions.#emphasizeSectionLabel(line));
        return `<p>${lines.join("<br>")}</p>`;
      })
      .join("\n");
  }

  /**
   * Emphasise a bare section label so it reads like the emphasised ones DDB ships on most
   * snippets. Only applied to blocks carrying no emphasis of their own
   */
  static #emphasizeSectionLabel(block: string): string {
    if (DDBDescriptions.#INLINE_EMPHASIS_REGEX.test(block)) return block;
    const match = (/^([A-Z][^.!?<>]{2,60})\.\s+(?=\S)/).exec(block);
    if (!match || !DDBDescriptions.#isSectionLabel(match[1])) return block;
    return `<strong>${match[1]}.</strong> ${block.slice(match[0].length)}`;
  }

  static #SECTION_BLOCK_TAG_REGEX = /<(\/?)(ul|ol|table|tbody|thead|tr|li|p|div|blockquote|td|th)\b[^>]*>/gi;

  /**
   * Remove block tags that are unbalanced within an extracted fragment:
   * closing tags whose opener sits outside the slice (the marker's containing
   * list/paragraph/table) and bare trailing container openers that belong to
   * the following section. Content-bearing unclosed blocks are kept - a
   * browser auto-closes those.
   */
  static #balanceSectionFragment(fragment: string): string {
    const removals: { index: number; length: number }[] = [];
    const stack: string[] = [];
    for (const match of fragment.matchAll(DDBDescriptions.#SECTION_BLOCK_TAG_REGEX)) {
      if (match.index === undefined) continue;
      const tag = match[2].toLowerCase();
      if (!match[1]) {
        stack.push(tag);
        continue;
      }
      const openIndex = stack.lastIndexOf(tag);
      if (openIndex === -1) {
        removals.push({ index: match.index, length: match[0].length });
      } else {
        // Anything the close skips over is treated as auto-closed.
        stack.splice(openIndex);
      }
    }
    for (const removal of removals.sort((a, b) => b.index - a.index)) {
      fragment = fragment.slice(0, removal.index) + fragment.slice(removal.index + removal.length);
    }
    return fragment.replace(/(?:<(?:ul|ol|table|tbody|thead|tr)\b[^>]*>\s*)+$/i, "").trim();
  }

  /**
   * Collect the section markers in a piece of DDB HTML. DDB commonly represents feature
   * subsections as a bold or italic label at the start of a paragraph/list item, or - in
   * snippets, which carry inline markup only - at the start of a blank-line-separated
   * block. A section ends at the next label of equal or stronger emphasis
   * (heading > strong/b > em/i/u); a weaker label - e.g. an italicised spell name opening
   * a paragraph inside a bold-labelled section - and inline emphasis such as a bold
   * damage die are not boundaries.
   */
  static #htmlSectionMarkers(html: string): ISectionMarker[] {
    const markerRegex = /<(h[1-6]|strong|b|em|i|u)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
    // A snippet has no block tags at all: its paragraph breaks are blank lines
    const blockStartRegex
      = /(?:^|(?<open><(?<block>p|li|div|blockquote|td|th)\b[^>]*>)|<br\b[^>]*>|\r?\n[ \t]*\r?\n)\s*$/i;
    // "<li><em><strong>Open the Void.</strong></em>" is a bold list label in italics: the outer tag
    // is the one matched, and its inner bold is never seen on its own. Only in a list item: a
    // paragraph's "<em><strong>Eye Rays.</strong></em>" is the feature's own title above italic
    // options ("1. Aversion Ray"), which must stay at the same rank to split.
    const wrapsBold = (content: string) => (/^\s*<(strong|b)\b[^>]*>[\s\S]*<\/\1\s*>\s*$/i).test(content);
    const rankOf = (tag: string, content: string, block: string | undefined): number => {
      if (tag.startsWith("h")) return 3;
      return tag === "strong" || tag === "b" || (block?.toLowerCase() === "li" && wrapsBold(content)) ? 2 : 1;
    };
    const markers: ISectionMarker[] = [];

    for (const match of html.matchAll(markerRegex)) {
      if (match.index === undefined) continue;
      const tag = match[1].toLowerCase();
      const isHeading = tag.startsWith("h");
      // A block boundary sits adjacent to its marker, so a bounded window
      // keeps the scan linear over long descriptions.
      const windowStart = Math.max(0, match.index - 256);
      const prefix = html.slice(windowStart, match.index);
      const blockStart = blockStartRegex.exec(prefix);

      // Strong/emphasized prose inside a section is not a new section.
      if (!isHeading && !blockStart) continue;

      markers.push({
        end: match.index + match[0].length,
        boundaryStart: isHeading ? match.index : windowStart + blockStart!.index,
        blockOpen: isHeading ? null : blockStart?.groups?.open ?? null,
        blockTag: isHeading ? null : blockStart?.groups?.block?.toLowerCase() ?? null,
        rank: rankOf(tag, match[2], blockStart?.groups?.block),
        name: DDBDescriptions.normalizeSectionLabel(match[2]),
        rawLabel: DDBDescriptions.#rawSectionLabel(match[2]),
      });
    }

    return markers;
  }

  /** The HTML named entities DDB puts in section labels, decoded to their characters. */
  static #NAMED_ENTITIES: Record<string, string> = {
    amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ",
    ldquo: "\u201c", rdquo: "\u201d", lsquo: "\u2018", rsquo: "\u2019",
    hellip: "\u2026", ndash: "\u2013", mdash: "\u2014",
  };

  /**
   * The label as DDB wrote it, minus markup and the punctuation that terminates it.
   * DDB labels sections "Frost Shot." or "Splashing Mucous (1 Charge):", and a generated
   * activity wants the words without either terminator; the case is kept so the activity
   * reads "Frost Shot" rather than the lowercased form used for matching.
   */
  static #rawSectionLabel(value: string): string {
    return value
      .replace(/<[^>]*>/g, "")
      .replace(/&#(\d+);/g, (_match, dec: string) => String.fromCodePoint(Number(dec)))
      .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
      // named entities are decoded before the terminator strip, or "&rdquo;" loses its semicolon
      .replace(/&([a-z]+);/gi, (match, name: string) => DDBDescriptions.#NAMED_ENTITIES[name.toLowerCase()] ?? match)
      .replace(/\s+/g, " ")
      .trim()
      // DDB quotes a spoken command word as its own label: <strong>"Cower."</strong>
      .replace(/^["'\u201c\u2018]+/, "")
      .replace(/["'\u201d\u2019]+$/, "")
      .replace(/[.:;!?]+$/g, "")
      .trim();
  }

  /**
   * Collect the section markers in a snippet whose labels carry no markup at all - a small
   * tail of DDB's features. In these a label is a short Title Case phrase ending in a period at
   * the start of the text or of a line. Candidates inside a line are not considered: ordinary
   * prose produces too many of them to use as section boundaries.
   */
  static #plainSectionMarkers(text: string): ISectionMarker[] {
    const markerRegex = /(?:^|\r?\n)[ \t]*([^\s.!?<>][^.!?<>]{1,59})\.(?=\s|$)\s*/g;
    const markers: ISectionMarker[] = [];

    for (const match of text.matchAll(markerRegex)) {
      if (match.index === undefined) continue;
      const label = match[1];
      if (!DDBDescriptions.#isSectionLabel(label)) continue;
      const leading = match[0].length - match[0].trimStart().length;
      markers.push({
        end: match.index + match[0].length,
        boundaryStart: match.index + leading,
        blockOpen: null,
        blockTag: null,
        rank: 2,
        name: DDBDescriptions.normalizeSectionLabel(label),
        rawLabel: DDBDescriptions.#rawSectionLabel(label),
      });
    }

    return markers;
  }

  static #sectionMarkers(source: string): ISectionMarker[] {
    const htmlMarkers = DDBDescriptions.#htmlSectionMarkers(source);
    if (htmlMarkers.length > 0) return htmlMarkers;
    return DDBDescriptions.#plainSectionMarkers(source);
  }

  /**
   * How many section labels does this text carry?
   * Used to spot a multi-section block of rules text that describes a whole feature rather than one of its activities.
   */
  static sectionLabelCount(source: string): number {
    if (!source?.trim()) return 0;
    return new Set(DDBDescriptions.#sectionMarkers(source).map((marker) => marker.name)).size;
  }

  /**
   * Locate the marker for an activity.
   * An exact label match wins; failing that a label wholly contained in the activity name does
   * e.g. DDB labels the Chef feat's rules "Bolstering Treats" while the activity that creates them is "Create Bolstering Treats".
   * Single-word labels are too weak to match.
   */
  static #findSectionMarker(markers: ISectionMarker[], normalizedName: string, exactOnly: boolean): number {
    const exact = markers.findIndex((marker) => marker.name === normalizedName);
    if (exact !== -1 || exactOnly) return exact;

    let best = -1;
    let bestLength = 0;
    let tied = false;
    markers.forEach((marker, index) => {
      if (marker.name.split(" ").filter(Boolean).length < 2) return;
      if (!` ${normalizedName} `.includes(` ${marker.name} `)) return;
      if (marker.name.length < bestLength) return;
      // two labels of equal weight both fit the name: attaching either would be a guess
      tied = marker.name.length === bestLength;
      best = index;
      bestLength = marker.name.length;
    });
    return tied ? -1 : best;
  }

  // Activity names carry a parenthesised qualifier to tell siblings apart - "Autumn (Save)",
  // "Summer (Damage)", "Fey Step (Teleport)". DDB never labels a section that way, so the
  // qualifier is dropped for a second lookup pass.
  static #ACTIVITY_QUALIFIER_REGEX = /\s*\([^()]*\)\s*$/;

  /**
   * Locate the section of a DDB description or snippet that describes an activity, and
   * return its label alongside the rules text.
   * An exact label match wins; failing that, and unless exactOnly is set, a label wholly contained in the activity name does.
   * Each pass is tried against the full activity name first, then against the name with its parenthesised qualifier removed.
   */
  static matchActivitySection(
    source: string, activityName: string, { exactOnly = false } = {},
  ): { label: string; section: string } | null {
    if (!source?.trim() || !activityName?.trim()) return null;

    const candidates = [activityName, activityName.replace(DDBDescriptions.#ACTIVITY_QUALIFIER_REGEX, "")]
      .map((name) => DDBDescriptions.normalizeSectionLabel(name))
      .filter((name, index, names) => name !== "" && names.indexOf(name) === index);
    if (candidates.length === 0) return null;

    const markers = DDBDescriptions.#sectionMarkers(source);
    let targetIndex = -1;
    for (const candidate of candidates) {
      targetIndex = DDBDescriptions.#findSectionMarker(markers, candidate, exactOnly);
      if (targetIndex !== -1) break;
    }
    if (targetIndex === -1) return null;

    const section = DDBDescriptions.#sliceSection(source, markers, targetIndex);

    return section ? { label: markers[targetIndex].name, section } : null;
  }

  /**
   * The rules text belonging to one marker: everything up to the next marker of equal or
   * greater emphasis, returned as a html fragment.
   */
  static #sliceSection(source: string, markers: ISectionMarker[], index: number): string {
    const target = markers[index];
    const next = markers.slice(index + 1).find((marker) => marker.rank >= target.rank);
    // a label whose full stop or colon sits just outside its bold tag ("<strong>Name</strong>.")
    // leaves that mark at the start of the section
    let section = source.slice(target.end, next?.boundaryStart ?? source.length).trim().replace(/^[.:]\s*/, "");

    // Restore the partial block containing an inline heading so the result is
    // valid HTML; a list-item label is left for the balancer, which strips the
    // dangling </li>
    if (target.blockOpen && target.blockTag !== "li") {
      section = `${target.blockOpen}${section}`;
      const emptyBlock = new RegExp(`^<${target.blockTag}\\b[^>]*>\\s*</${target.blockTag}>\\s*`, "i");
      section = section.replace(emptyBlock, "");
    }

    return DDBDescriptions.#balanceSectionFragment(section);
  }

  /**
   * Every section of a DDB description, in source order.
   *
   * Only the markers at the strongest rank present are treated as boundaries, so a bold
   * "Frost Shot." opens a section while an italicised spell name inside it does not. This is
   * the enumerate-all sibling of {@link matchActivitySection}, which looks one section up by
   * name; callers that need to act on each mode of a multi-mode item want this one.
   *
   * `belowHeadings` asks instead for the bold labels under the headings of a text that has both,
   * each still ending at the next heading: a lair block's `<h4>Lair Actions</h4>` covers every
   * option, and only the bold label tells one from another. A text without headings has no
   * such level and returns nothing.
   */
  static sections(source: string, { belowHeadings = false } = {}): ISectionSlice[] {
    if (!source?.trim()) return [];
    const markers = DDBDescriptions.#sectionMarkers(source);
    if (markers.length === 0) return [];

    const topRank = Math.max(...markers.map((marker) => marker.rank));
    if (belowHeadings && topRank !== 3) return [];
    const rank = belowHeadings ? 2 : topRank;
    const slices: ISectionSlice[] = [];
    markers.forEach((marker, index) => {
      if (marker.rank !== rank) return;
      const section = DDBDescriptions.#sliceSection(source, markers, index);
      if (!section) return;
      slices.push({
        label: marker.name,
        rawLabel: marker.rawLabel,
        section,
        start: marker.boundaryStart,
      });
    });

    return slices;
  }

  /** The rules text of {@link matchActivitySection}, for callers that do not need the label. */
  static extractActivitySection(source: string, activityName: string, { exactOnly = false } = {}): string | null {
    return DDBDescriptions.matchActivitySection(source, activityName, { exactOnly })?.section ?? null;
  }

  /** Alternation of the six ability long names, for the save-parsing regexes. */
  static SAVE_ABILITY_NAMES = DICTIONARY.actor.abilities.map((ability) => ability.long).join("|");

  /**
   * Map long ability names captured from a description to system keys, dropping
   * anything that is not one of the six abilities. `save.ability` is a choice
   * list, so "Strength or Dexterity saving throw" legitimately yields two.
   */
  static saveAbilityKeys(...names: (string | undefined)[]): string[] {
    return names.reduce((keys: string[], name) => {
      const key = DICTIONARY.actor.abilities.find((ability) => ability.long === name?.toLowerCase())?.value;
      if (key && !keys.includes(key)) keys.push(key);
      return keys;
    }, []);
  }

  /**
   * Rules text with its markup and entities resolved, for the regexes that read a whole sentence.
   * Block tags become spaces so two paragraphs never run their last and first words together.
   */
  static plainText(source: string): string {
    return (source ?? "")
      .replace(/<(?:br|\/?p|\/?div|\/?li|\/?ul|\/?ol|\/?tr|\/?td|\/?th|\/?table|\/?h[1-6]|\/?blockquote)\b[^>]*>/gi, " ")
      .replace(/<[^>]*>/g, "")
      .replace(/&#(\d+);/g, (_match, dec: string) => String.fromCodePoint(Number(dec)))
      .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&([a-z]+);/gi, (match, name: string) => DDBDescriptions.#NAMED_ENTITIES[name.toLowerCase()] ?? match)
      .replace(/\s+/g, " ")
      .trim();
  }

  static #HALF_ON_SAVE_REGEX = /or half as much damage on a successful one|Success:\s*Half damage/i;

  /**
   * Half damage on a success in wordings `halfOnSave` does not read: a success sentence of its own
   * ("On a successful save, a creature takes half as much damage only", "On a success the creature
   * takes half the damage", "If the saving throw is successful, the target takes half the bludgeoning
   * damage"), the inline "or half as much on a success", "and half as much damage and isn't knocked
   * prone on a successful one", "or taking half as much damage and not falling prone on a successful
   * one", and the spaced or partial 2024 "Success : Half damage", "Success: Half the initial damage
   * only". The inline form needs its "or"/"and": "would normally take half damage on a successful
   * save" is Evasion, not this save.
   */
  static #HALF_ON_SUCCESS_SENTENCE = new RegExp([
    "\\bOn a success(?:ful (?:save|saving throw|one))?[,;]? (?:[\\w'’-]+ ){1,3}?takes? (?:only )?half (?:as much |the |that )?(?:[a-z]+ )?damage\\b",
    "\\b(?:or|and) (?:taking )?half (?:as much )?(?:damage )?(?:and [^.]{0,40}? )?on a success(?:ful (?:save|saving throw|one))?\\b",
    "\\bIf the saving throw (?:is successful|succeeds), (?:[\\w'’-]+ ){1,3}?takes? (?:only )?half\\b",
    "\\bSuccess\\s*:\\s*Half (?:the )?(?:initial )?damage\\b",
  ].join("|"), "i");

  /**
   * Whether the text up to the save after this one halves the damage on a success.
   * A later save's success sentence ("At the end of the next turn, ... must make a DC 16 Strength
   * saving throw. ... On a successful save, a creature takes half as much damage") is that save's.
   */
  static #halfOnSuccessFor(text: string, save: RegExpMatchArray | null): boolean {
    if (save?.index === undefined) return DDBDescriptions.#HALF_ON_SUCCESS_SENTENCE.test(text);
    const saveIndex = save.index;
    const nextSave = new RegExp(`DC \\d+ (?:${DDBDescriptions.SAVE_ABILITY_NAMES})(?: or (?:${DDBDescriptions.SAVE_ABILITY_NAMES}))? saving throw|(?:${DDBDescriptions.SAVE_ABILITY_NAMES}) Saving Throw[^:]{0,40}:\\s*DC \\d+`, "gi");
    // past the whole save, so "Strength or Dexterity Saving Throw: DC 16" does not end at its own
    // second ability
    nextSave.lastIndex = saveIndex + save[0].length;
    const end = nextSave.exec(text)?.index ?? text.length;
    // from the start: a save printed without its DC ("must make a 16 Dexterity saving throw ... On a
    // success, a creature takes half the damage") leaves a later restated DC save as the match
    return DDBDescriptions.#HALF_ON_SUCCESS_SENTENCE.test(text.slice(0, end));
  }

  /**
   * Does one save's own text halve the damage on a success, in any wording `featureBasics` reads
   * ("On a successful save, a creature takes half as much damage")?
   */
  static halfOnSuccess(text: string): boolean {
    return DDBDescriptions.halfOnSave(text) || DDBDescriptions.#HALF_ON_SUCCESS_SENTENCE.test(text ?? "");
  }

  /** Does this text say a successful save halves the damage? */
  static halfOnSave(text: string): boolean {
    return DDBDescriptions.#HALF_ON_SAVE_REGEX.test(text ?? "");
  }

  /** Remove `<table>` blocks, whose saves are rows of a random table rather than properties. */
  static stripTables(text: string): string {
    return (text ?? "").replace(/<table[\s\S]*?<\/table>/gi, " ");
  }

  /**
   * Every saving throw named in a piece of rules text, in source order.
   *
   * Unlike {@link DDBDescriptions.dcParser} and `DDBItem.parseSaveFromDescription`, which stop at
   * the first match, this collects them all so a caller can build one activity per property of a
   * multi-mode item. Abilities are matched against the whitelist alternation rather than a `\w+`
   * wildcard: a wildcard swallows the "DC 15 " prefix and pairs a DC with an ability from a
   * different sentence.
   *
   * Both printings' word orders are read - the 2014 "DC 15 Dexterity saving throw" and the 2024
   * "Dexterity Saving Throw: DC 15" - plus the spell-save-DC phrasing, which has a  `calculation` instead of a `formula`.
   */
  static parseSaves(source: string): IParsedSave[] {
    if (!source?.trim()) return [];
    // Tags are stripped before matching: DDB splits the 2024 wording across markup
    // ("<em>Dexterity Saving Throw:</em> DC 18"), which no single regex can span. A regex strip
    // rather than a DOM round-trip keeps this usable in DOM-less environments.
    const text = DDBDescriptions.plainText(source);
    const abilities = DDBDescriptions.SAVE_ABILITY_NAMES;
    const half = DDBDescriptions.halfOnSave(text);
    const saves: IParsedSave[] = [];
    // Several patterns can describe one sentence; the first to claim a span of the text owns it,
    // so an explicit DC is never re-read as a bare spell-save phrasing.
    const claimed: { start: number; end: number }[] = [];

    const push = (match: RegExpExecArray | RegExpMatchArray, ability: string[], calculation: string, formula: string): void => {
      if (ability.length === 0) return;
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (claimed.some((span) => start < span.end && end > span.start)) return;
      claimed.push({ start, end });
      saves.push({ ability, dc: { calculation, formula }, index: start, half });
    };

    const explicit = new RegExp(`DC (\\d+) (${abilities})(?: or (${abilities}))? sav(?:e|ing throw)`, "gi");
    for (const match of text.matchAll(explicit)) {
      push(match, DDBDescriptions.saveAbilityKeys(match[2], match[3]), "", match[1]);
    }

    const explicit2024 = new RegExp(`(${abilities})(?: or (${abilities}))? Saving Throw(?:\\s*\\([^)]*\\))?:\\s*DC (\\d+)`, "gi");
    for (const match of text.matchAll(explicit2024)) {
      push(match, DDBDescriptions.saveAbilityKeys(match[1], match[2]), "", match[3]);
    }

    const spellSave = new RegExp(
      `(${abilities})(?: or (${abilities}))? sav(?:e|ing throw)[^.]{0,40}?against your spell save DC`, "gi",
    );
    for (const match of text.matchAll(spellSave)) {
      push(match, DDBDescriptions.saveAbilityKeys(match[1], match[2]), "spellcasting", "");
    }

    return saves.sort((a, b) => a.index - b.index);
  }

  /** Two saves are the same property when they ask for the same roll against the same DC. */
  /**
   * The text each save's own damage is read from, keyed by `saveKey`, for rules text that names
   * several saves without labelled sections: from the save to the next save in the same
   * paragraph, or to the paragraph's end. A paragraph bounds it because the next paragraph is
   * usually another action whose damage comes before its own save. The first occurrence of a
   * key wins, matching the order `parseSaves` lists them in.
   * @param {string} source rules text (HTML)
   * @returns {Map<string, string>} plain text per save key
   */
  static saveDamageTexts(source: string): Map<string, string> {
    const texts = new Map<string, string>();
    const paragraphs = DDBDescriptions.stripTables(source ?? "")
      .split(/<(?:br|\/?p|\/?div|\/?li|\/?ul|\/?ol|\/?h[1-6]|\/?blockquote)\b[^>]*>/i);
    for (const paragraph of paragraphs) {
      const saves = DDBDescriptions.parseSaves(paragraph);
      if (saves.length === 0) continue;
      const plain = DDBDescriptions.plainText(paragraph);
      const starts = saves.map((save) => save.index).sort((a, b) => a - b);
      for (const save of saves) {
        const key = DDBDescriptions.saveKey(save);
        if (texts.has(key)) continue;
        const end = starts.find((index) => index > save.index) ?? plain.length;
        texts.set(key, plain.slice(save.index, end));
      }
    }
    return texts;
  }

  /**
   * Where each save of a multi-save text without labelled sections sits, keyed by `saveKey`, for
   * reading its own target: the sentence that asks for the save (from its start, or the previous
   * save, to its full stop) and the sentences before it back to the previous save or the start of
   * the paragraph, nearest last. A lair block puts each action's area in the sentence before its
   * save ("A cloud fills a 20-foot-radius sphere ... Each creature in the cloud must succeed on
   * a DC 15 Constitution saving throw"). A paragraph ending in a colon leads the first save of
   * each save paragraph that follows it. The first occurrence of a key wins.
   * @param {string} source rules text (HTML)
   * @returns {Map<string, { sentence: string; lead: string[] }>} scopes per save key
   */
  static saveScopes(source: string): Map<string, { sentence: string; lead: string[] }> {
    const scopes = new Map<string, { sentence: string; lead: string[] }>();
    const paragraphs = DDBDescriptions.stripTables(source ?? "")
      .split(/<(?:br|\/?p|\/?div|\/?li|\/?ul|\/?ol|\/?h[1-6]|\/?blockquote)\b[^>]*>/i);
    // a paragraph ending in a colon introduces the ones after it ("All creatures within 60 feet
    // of the grenade suffer the following effects:"), so it leads each of their first saves
    let introduction: string[] = [];
    for (const paragraph of paragraphs) {
      const plain = DDBDescriptions.plainText(paragraph);
      if (!plain) continue;
      const saves = DDBDescriptions.parseSaves(paragraph).sort((a, b) => a.index - b.index);
      let previousEnd = 0;
      for (const save of saves) {
        const stop = plain.indexOf(". ", save.index);
        const end = stop < 0 ? plain.length : stop + 1;
        const stopBefore = plain.lastIndexOf(". ", save.index);
        const start = Math.max(previousEnd, stopBefore < 0 ? 0 : stopBefore + 2);
        const key = DDBDescriptions.saveKey(save);
        if (!scopes.has(key)) {
          const lead = plain.slice(previousEnd, start).split(/(?<=\.)\s+/).map((part) => part.trim()).filter(Boolean);
          scopes.set(key, { sentence: plain.slice(start, end).trim(), lead: previousEnd === 0 ? [...introduction, ...lead] : lead });
        }
        previousEnd = Math.max(previousEnd, end);
      }
      // the introduction holds for the run of save paragraphs after it; any other paragraph ends it
      if (plain.endsWith(":")) introduction = plain.split(/(?<=\.)\s+/).map((part) => part.trim()).filter(Boolean);
      else if (saves.length === 0) introduction = [];
    }
    return scopes;
  }

  /**
   * The damage parts a save's own text names: what it deals on the failed save, or, when it
   * deals nothing then, the damage its consequence deals at the start of a turn (a swallow's
   * digestion) so the card still carries it.
   * @param {string} text a save's damage text, from `saveDamageTexts`
   * @returns {I5eDamagePart[]} the parts, possibly empty
   */
  static saveOwnDamageParts(text: string): I5eDamagePart[] {
    const { parts, otherParts } = DDBDescriptions.parseDamageParts(text);
    return parts.length > 0 ? parts : otherParts;
  }

  /** A sentence that ties damage it names before the save to that save's outcome. */
  /**
   * An area placed at a point rather than on a creature: "each creature within 10 feet of that
   * point", "within 10 feet of the space it left", "within 5 feet of its destination". By the
   * rules a Sphere extends from a point of origin and an Emanation from a creature or object that
   * it moves with, so these are spheres, as the official modules model a point-placed area.
   */
  static POINT_AREA_EXPRESSION = /\bwithin (\d+)(?: |-)(?:feet|foot|ft\.?) of (?:a|that|the|this|each|one|its|their|his|her) (?:chosen |same |new )?(?:point|space|spot|location|destination|square)s?\b/i;

  /**
   * The shape of a "5-foot-radius geyser" that names no shape of its own: a height makes it a
   * cylinder ("a 20-foot-high, 5-foot-radius geyser"), a point of origin a sphere, and anything
   * else stays an emanation around whatever it surrounds.
   */
  static unnamedRadiusShape(text: string): "cylinder" | "sphere" | "radius" {
    if ((/\bcylinder\b|\b\d+[- ]foot[- ](?:high|tall)\b|\b\d+ feet (?:high|tall)\b/i).test(text)) return "cylinder";
    // "a point it can see", not "1 hit point"
    if ((/\b(?:a|that|the|this|one) point\b/i).test(text)) return "sphere";
    return "radius";
  }

  /**
   * The first area a piece of rules text names: "in a 15-foot Cone", "within 30 feet of you". The
   * shape word can follow the size ("20-foot-radius Sphere", "10-foot-radius, 40-foot-high Cylinder",
   * "30-foot-radius circle"), and the 2024 text capitalises it. A bare radius, or an emanation, is the
   * area around its origin, which dnd5e calls `radius`, as is light shed in a sphere ("shed light in
   * a 60-foot radius sphere") and an area that "remains centered on" or "moves with" its source; "of
   * the sphere" names an object, not a shape. `sizeWord` is the word after the size ("of you" for a
   * range around the user) and `index` where the match starts. `ignoreTargetRanges` skips a
   * target's range ("one creature within 30 feet"); `areaOnly` reads only "in a ..." areas, never a
   * range "of you".
   */
  static textArea(text: string, { ignoreTargetRanges = false, areaOnly = false } = {}):
    { type: TTemplate; size: string; height: string; sizeWord: string; index: number } | null {
    const lookbehind = ignoreTargetRanges ? "(?<!creature you can see |an object you can see |one creature )" : "";
    const lead = areaOnly ? "in a" : "within|in a|fills a";
    const sizeWords = `cone|radius|emanation|sphere|cylinder|line|cube|of it|of an|of the${areaOnly ? "" : "|of you|of yourself"}`;
    const regex = new RegExp(`${lookbehind}(?:${lead}) (\\d+)(?: |-)(?:feet|foot|ft|ft\\.)(?: |-)(${sizeWords})(?:,? (\\d+)(?: |-)(?:feet|foot|ft)(?: |-)(?:high|tall))?(?:[ -](sphere|cylinder|circle|emanation)\\b)?`, "i");
    const match = regex.exec(text);
    if (!match) return null;
    const sizeWord = match[2].trim().toLowerCase();
    const shedsLight = (/\blight\s*$/i).test(text.slice(0, match.index));
    const follows = (/^\s*(?:that )?(?:remains centered on|moves with)\b/i).test(text.slice(match.index + match[0].length));
    const shape = (!sizeWord.startsWith("of") && !shedsLight && !follows && match[4]) ? match[4].toLowerCase() : sizeWord;
    const named = shape === "emanation" ? "radius" : shape;
    const type = (["cone", "radius", "sphere", "cylinder", "circle", "line", "cube"].includes(named) ? named : "radius") as TTemplate;
    return { type, size: match[1], height: type === "cylinder" ? (match[3] ?? "") : "", sizeWord, index: match.index };
  }

  static SAVE_DAMAGE_TIE = /\bhalf as much\b|\bif (?:it|they|the target|a creature) fails?\b|\bon a failed save\b|\bon a failure\b/i;

  /** A sentence that continues a save with its outcome ("On a failed save, ..."). */
  static #RIDER_OUTCOME_START = /^(?:On a (?:failed save|failure|successful save|success)|If (?:it|the target|the creature|a creature|they|that creature) (?:fails|succeeds|failed|succeeded)|(?:A|Any|Each) (?:creature|target) that (?:fails|succeeds)|Failure|Success|Fail|(?:It|The target|The creature|That creature|(?:A|Each|Any) (?:creatures?|targets?)) (?:also )?(?:takes|is|has|falls|becomes|can't))\b/i;

  /** Success, as opposed to failure, outcomes: what a creature that makes the save suffers. */
  static #RIDER_SUCCESS = /^(?:On a (?:successful save|success)|If (?:it|the target|the creature|a creature|they|that creature) succeed|(?:A|Any|Each) (?:creature|target) that succeeds|Success)/i;

  /** Where a save sentence turns to what a success does: ", or half as much damage on a successful one". */
  static #RIDER_SUCCESS_CLAUSE = /,?\s*(?:or|and) (?:takes? )?half as much|[,;]\s*on a success(?:ful save)?\b|\bor half (?:as much )?damage\b/i;

  /** A sentence about damage each turn afterwards is the effect's, not the save's. */
  static #RIDER_ONGOING = /\bat the (?:start|end) of each\b|\beach (?:of its|of their) turns\b/i;

  /**
   * A weapon rider save read from its own words: the paragraph that asks for it, the sentences
   * before it in that paragraph, and its outcome - the rest of its sentence plus the outcome
   * sentences straight after it ("On a failed save, ..."), split into what a failure and what a
   * success does. A sentence about damage at the start of each later turn, or anything else,
   * ends the outcome. The save is found by its ability rather than its key so a prose DC ("DC 10
   * plus your Proficiency Bonus") still finds its sentence; a numeric DC prefers the paragraph
   * that names it.
   * @param {string} source rules text (HTML)
   * @param {object} save the save, as `saveKey` takes it
   * @returns {object | null} null when no sentence asks for the save
   */
  static saveRiderOutcome(
    source: string,
    save: { ability?: string[] | null; dc?: { calculation?: string; formula?: string } | null },
  ): { paragraph: string; lead: string; sentence: string; failure: string; success: string; half: boolean } | null {
    const names = (save.ability ?? [])
      .map((key) => DICTIONARY.actor.abilities.find((ability) => ability.value === key)?.long)
      .filter((name): name is T5eAbilityLongNames => Boolean(name));
    if (names.length === 0) return null;
    const saveRegex = new RegExp(`\\b(?:${names.join("|")})\\b(?: or \\w+)? sav(?:e|ing throw)|\\b(?:${names.join("|")}) Saving Throw\\b`, "i");
    const paragraphs = DDBDescriptions.stripTables(source ?? "")
      .split(/<(?:br|\/?p|\/?div|\/?li|\/?ul|\/?ol|\/?h[1-6]|\/?blockquote)\b[^>]*>/i)
      .map((paragraph) => DDBDescriptions.plainText(paragraph))
      .filter((paragraph) => saveRegex.test(paragraph));
    if (paragraphs.length === 0) return null;
    const dc = save.dc?.formula && (/^\d+$/).test(save.dc.formula) ? save.dc.formula : null;
    const paragraph = (dc ? paragraphs.find((text) => text.includes(`DC ${dc}`) || text.includes(`DC: ${dc}`)) : null) ?? paragraphs[0];
    const match = saveRegex.exec(paragraph);
    if (!match) return null;
    const stopBefore = paragraph.lastIndexOf(". ", match.index);
    const sentenceStart = stopBefore < 0 ? 0 : stopBefore + 2;
    const lead = paragraph.slice(0, sentenceStart).trim();
    const rest = paragraph.slice(match.index);
    const [first, ...following] = rest.split(DDBDescriptions.#SENTENCE_SPLIT_REGEX);
    const sentence = paragraph.slice(sentenceStart, match.index) + first;

    const clause = DDBDescriptions.#RIDER_SUCCESS_CLAUSE.exec(first);
    const failure: string[] = [clause ? first.slice(0, clause.index) : first];
    const success: string[] = clause ? [first.slice(clause.index)] : [];
    for (const next of following) {
      if (!DDBDescriptions.#RIDER_OUTCOME_START.test(next) || DDBDescriptions.#RIDER_ONGOING.test(next)) break;
      if (DDBDescriptions.#RIDER_SUCCESS.test(next)) success.push(next);
      else failure.push(next);
    }
    const outcome = [...failure, ...success].join(" ");
    return {
      paragraph,
      lead,
      sentence,
      failure: failure.join(" "),
      success: success.join(" "),
      half: (/\bhalf as much\b|\bhalf (?:the )?damage\b/i).test(outcome),
    };
  }

  /**
   * The damage a rider save deals, read from its own words (`saveRiderOutcome`): what its failure
   * deals, plus damage earlier in the save's own sentence only when that sentence ties it to the
   * save ("dealing 9d8 cold damage ... if they fail a DC 18 Constitution saving throw, or half as
   * much on a success"). Damage the hit deals before the save ("takes an extra 2d6 damage and
   * must succeed on a DC 15 Strength saving throw") is the attack's, and damage at the start of
   * each later turn belongs to the effect the failure imposes, not the save.
   * @param {string} source rules text (HTML)
   * @param {object} save the save to read, as `saveKey` takes it
   * @returns {I5eDamagePart[] | null} the parts, possibly empty; null when the save is not in the text
   */
  static saveRiderDamageParts(
    source: string,
    save: { ability?: string[] | null; dc?: { calculation?: string; formula?: string } | null },
  ): I5eDamagePart[] | null {
    const outcome = DDBDescriptions.saveRiderOutcome(source, save);
    if (!outcome) return null;
    const ownText = outcome.failure.replace(/\bat the (?:start|end) of each\b.*$/i, "");
    const parts = DDBDescriptions.parseDamageParts(ownText).parts;
    const savePhrase = outcome.sentence.search(/saving throw|\bsave\b/i);
    const before = savePhrase > 0 ? outcome.sentence.slice(0, savePhrase) : "";
    if (before && DDBDescriptions.SAVE_DAMAGE_TIE.test(outcome.sentence)) {
      parts.unshift(...DDBDescriptions.parseDamageParts(before).parts);
    }
    return parts;
  }

  static saveKey(save: { ability?: string[] | null; dc?: { calculation?: string; formula?: string } | null }): string {
    const ability = [...(save.ability ?? [])].sort().join("+");
    return `${save.dc?.calculation ?? ""}|${save.dc?.formula ?? ""}|${ability}`;
  }

  // ---------------------------------------------------------------------------
  // Ability checks
  // ---------------------------------------------------------------------------

  /**
   * "DC 15 Strength (Athletics) check", with an optional "or Dexterity (Acrobatics)" alternative
   * and an optional "using thieves' tools" suffix. Only the prose order is read: the 2024
   * stat-block "Check: DC 15" order does not occur in the item corpus.
   */
  static #CHECK_REGEX = new RegExp(
    `DC (\\d+) (${DDBDescriptions.SAVE_ABILITY_NAMES})(?: \\(([^)]+)\\))?`
    + `(?: or (${DDBDescriptions.SAVE_ABILITY_NAMES})(?: \\(([^)]+)\\))?)?`
    + ` (?:ability )?check(?: using (?:the )?([A-Za-z\\u2019' ]+?(?:tools|supplies|kit)))?`,
    "gi",
  );

  /**
   * A sentence boundary: terminal punctuation followed by whitespace and a capital, digit or quote,
   * or a word's last letter, the punctuation and a capital where stripping the markup joined two
   * paragraphs ("turns.If"; never "D.C." or a closing quote).
   */
  static #SENTENCE_SPLIT_REGEX = /(?<=[.!?])\s+(?=[A-Z0-9“"(])|(?<=[a-z][.!?])(?=[A-Z])/g;

  /** The sentence after a check names its outcome, so it belongs to the check. */
  static #CHECK_OUTCOME_REGEX = /^(?:On a success|If (?:the check|you|it) succeeds?|If you succeed|Success:)/i;

  /**
   * A check RELEASES something the item did: frees, escapes, breaks or bursts a restraint, ends an
   * effect or condition, pulls something off, extinguishes.
   * Deliberately absent: move/push/knock (contests against a fixed object such as the Immovable Rod), and a general "remove".
   * The Silver ammunition family says a penalty "can be removed by" a tool check at a rest.
   */
  static #RELEASE_CHECK_REGEX = new RegExp([
    String.raw`\bescap(?:e|es|ed|ing)\b`,
    String.raw`\bfree(?:s|d|ing)?\b(?!\s+(?:hand|action|use))`,
    String.raw`\bburst(?:s|ing)?\b`,
    String.raw`\bbreak(?:s|ing)? (?:free|the|them|it|out)\b`,
    String.raw`\bno longer (?:restrained|grappled|affected|bound|grafted|enveloped|attached|buried|engulfed|trapped)\b`,
    // "the buried creature no longer has the prone or restrained condition"
    String.raw`\bno longer (?:has|have) the \w+(?: (?:or|and) \w+)? conditions?\b`,
    String.raw`\bend(?:s|ing)? (?:the|this) (?:\w+ )?(?:effect|condition|damage|grapple)\b`,
    // "ending its effects on a success", "ending the curse on a success", "ending the buried state on
    // a success": what the check achieves, not a failure's cost ("or lose Concentration, ending its effects")
    String.raw`\bend(?:s|ing)? (?:the|this|its|their) (?:\w+ )?(?:effects?|curse|state) on a success\b`,
    String.raw`\b(?:condition|effect) ends\b`,
    String.raw`\bceases to be affected\b`,
    String.raw`\bextinguish`,
    String.raw`\bdetach(?:es|ed|ing)?\b`,
    // "scrape it off the hull", "pry the devoured target out of the skeleton's jaws", "cut off the
    // beard", "break a tentacle"
    String.raw`\b(?:scrape|scrapes|scraping|brush|brushes|brushing)\b[^.]{0,30}\boff\b`,
    String.raw`\bpr(?:y|ies|ying)\b[^.,]{0,40}\bout\b`,
    String.raw`\bcut(?:s|ting)? (?:off|free|loose)\b`,
    String.raw`\bbreak(?:s|ing)? (?:a|an|one) (?:\w+ )?(?:tentacle|tendril|limb|chain|strand|thread|web|net|vine|root|bond|shackle|manacle)s?\b`,
    String.raw`\bpull(?:s|ing)? [^.]{0,30}\b(?:off|out|free)\b`,
    String.raw`\bdislodg|\bliberat|\breleas(?:e|es|ing)\b`,
    // "remove the claw with a successful DC 14 Wisdom (Medicine) check", "remove one metal object"
    String.raw`\bremov(?:e|es|ing) (?:the|one|a|an) \w`,
    String.raw`\bextricat`,
    String.raw`\bforces its way out\b`,
  ].join("|"), "i");

  /**
   * The rest of a sentence from a DC: the swallowing monster's own roll to hold its meal down ("or
   * regurgitate all swallowed creatures"), never a creature spitting out a thing ("or regurgitate the seed").
   */
  static #SELF_REGURGITATE_REGEX = /^[^.]*\bor (?:\w+ )?regurgitates? (?:all |the |that |any )?(?:swallowed )?(?:creatures?|targets?)\b/i;

  /** A feature taking a creature in: "is swallowed", "pulls a creature ... into its hollow body". */
  static #SWALLOWS_REGEX = /\bswallow|\binto (?:its|their) (?:\w+ )?(?:body|maw|mouth|gullet|stomach|belly)\b/i;

  /**
   * Whether the DC at `index` is the swallowing monster's own roll to keep its meal down ("must
   * succeed on a DC 21 Constitution saving throw ... or (immediately) regurgitate all swallowed
   * creatures") on a feature that takes the creature in earlier, so is never a save its
   * target makes. A trait that is only that roll (Shock Susceptibility: "If the hertilod takes
   * lightning damage, ... it must succeed on a DC 15 Constitution saving throw or immediately
   * regurgitate") keeps it as its own.
   */
  static isSwallowerRollAt(text: string, index: number): boolean {
    return DDBDescriptions.#SELF_REGURGITATE_REGEX.test(text.slice(index))
      && DDBDescriptions.#SWALLOWS_REGEX.test(text.slice(0, text.lastIndexOf(".", index) + 1));
  }

  /**
   * Wording that vetoes a release reading of the check sentence itself: an Ioun Stone's
   * "attack roll against AC 24 or a successful DC 24 Dexterity (Acrobatics) check", a Hideaway
   * Vase lid held shut "preventing you from leaving", lock-picking, and repair checks at a rest.
   */
  static #NOT_RELEASE_CHECK_REGEX = /\bagainst AC \d+|\bpreventing\b|\bpick (?:the|this)\b|\b(?:Short|Long) Rest\b/i;

  /** A release check worded as getting out of something, which names the activity "Escape Check". */
  static #ESCAPE_CHECK_REGEX = /escap|free|burst|break|restrain|grappl|bound|way out|grafted|envelop|attached|buried|engulf|trapped|extricat/i;

  static #CHECK_ACTIVATION_REGEX = /(bonus action)|(\breaction\b)|(\b(?:an?|its|their|your|the) action\b|\b(?:Utilize|Magic|Study|Influence|Search) action\b)/i;

  /** Skill labels DDB writes that are not the dnd5e label. */
  static #SKILL_LABEL_ALIASES: Record<string, string> = {
    "handle animal": "ani",
  };

  /**
   * Map the parenthesised qualifier of a check ("Athletics", "Arcana or History",
   * "smith's or tinker's tools") to skill and tool keys. Unknown labels - "its choice" - are dropped.
   */
  static checkAssociatedKeys(...qualifiers: (string | undefined)[]): string[] {
    const keys: string[] = [];
    for (const qualifier of qualifiers) {
      if (!qualifier) continue;
      for (const rawLabel of qualifier.split(/\s+or\s+|,\s*/)) {
        const label = rawLabel.replace(/’/g, "'").trim().toLowerCase();
        if (!label) continue;
        const skill = DICTIONARY.actor.skills.find((entry) => entry.label.toLowerCase() === label)?.name
          ?? DDBDescriptions.#SKILL_LABEL_ALIASES[label];
        const tool = skill ? undefined : DICTIONARY.actor.proficiencies.find((entry) =>
          entry.type === "Tool" && entry.baseTool && entry.name.replace(/’/g, "'").toLowerCase().startsWith(label),
        )?.baseTool;
        const key = skill ?? tool;
        if (key && !keys.includes(key)) keys.push(key);
      }
    }
    return keys;
  }

  /** A check's sentence opening "Doing so requires" or "This takes an action" names its action in the sentence before. */
  static #CHECK_BACK_REFERENCE_REGEX = /^(?:Doing so|This (?:takes|requires))\b/i;

  /**
   * The text a check at `position` is classified by: `checkSentence` (its own sentence, with the one
   * before when it opens "Doing so requires a successful DC 12 Strength check") for the veto wording,
   * and `sentence` (that plus the next sentence when it opens with the outcome) for the release.
   */
  static #checkReading(sentences: { text: string }[], position: number): { checkSentence: string; sentence: string } {
    const own = sentences[position].text;
    const previous = sentences[position - 1];
    const checkSentence = previous && DDBDescriptions.#CHECK_BACK_REFERENCE_REGEX.test(own) ? `${previous.text} ${own}` : own;
    const next = sentences[position + 1];
    const sentence = next && DDBDescriptions.#CHECK_OUTCOME_REGEX.test(next.text)
      ? `${checkSentence} ${next.text}`
      : checkSentence;
    return { checkSentence, sentence };
  }

  /** The sentences of a plain-text passage with their offsets, so a match can be located in one. */
  static #sentences(text: string): { start: number; end: number; text: string }[] {
    const sentences: { start: number; end: number; text: string }[] = [];
    let start = 0;
    for (const match of text.matchAll(DDBDescriptions.#SENTENCE_SPLIT_REGEX)) {
      const end = match.index ?? 0;
      sentences.push({ start, end, text: text.slice(start, end) });
      start = end + match[0].length;
    }
    sentences.push({ start, end: text.length, text: text.slice(start) });
    return sentences;
  }

  /**
   * Every explicit-DC ability check named in a piece of rules text, in source order, each
   * classified by whether it releases something the item did.
   *
   * The unit of classification is the sentence: the check's own sentence, plus the next one when
   * it opens with the outcome ("The restrained target can use its action to make a DC 15 Strength
   * check. On a success, ...") and the one before when it opens "Doing so requires". The veto
   * wording is tested on the check sentence alone.
   * Callers strip `<table>` blocks first, as for {@link DDBDescriptions.parseSaves}.
   */
  static parseChecks(source: string): IParsedCheck[] {
    if (!source?.trim()) return [];
    const text = DDBDescriptions.plainText(source);
    const sentences = DDBDescriptions.#sentences(text);
    const checks: IParsedCheck[] = [];

    for (const match of text.matchAll(DDBDescriptions.#CHECK_REGEX)) {
      const index = match.index ?? 0;
      const abilities = DDBDescriptions.saveAbilityKeys(match[2], match[4]);
      if (abilities.length === 0) continue;
      const position = sentences.findIndex((sentence) => index >= sentence.start && index < sentence.end);
      const { checkSentence, sentence } = position < 0
        ? { checkSentence: text, sentence: text }
        : DDBDescriptions.#checkReading(sentences, position);
      const release = DDBDescriptions.#RELEASE_CHECK_REGEX.test(sentence)
        && !DDBDescriptions.#NOT_RELEASE_CHECK_REGEX.test(checkSentence);
      const escape = release && DDBDescriptions.#ESCAPE_CHECK_REGEX.test(sentence);
      const activationMatch = checkSentence.match(DDBDescriptions.#CHECK_ACTIVATION_REGEX);
      // escaping is an action in both rulesets even when the sentence does not say so
      const activation = activationMatch?.[1]
        ? "bonus"
        : activationMatch?.[2]
          ? "reaction"
          : activationMatch?.[3] || escape
            ? "action"
            : "special";
      checks.push({
        abilities,
        associated: DDBDescriptions.checkAssociatedKeys(match[3], match[5], match[6]),
        dc: { calculation: "", formula: match[1] },
        index,
        sentence: sentence.trim(),
        release,
        escape,
        activation,
      });
    }

    return checks.sort((a, b) => a.index - b.index);
  }

  /**
   * Whether the check at this offset releases something the feature did, read as
   * {@link DDBDescriptions.parseChecks} reads it: its sentence, with the next when that opens with
   * the outcome.
   */
  static isReleaseCheckAt(text: string, index: number): boolean {
    const sentences = DDBDescriptions.#sentences(text);
    const position = sentences.findIndex((sentence) => index >= sentence.start && index < sentence.end);
    if (position < 0) return false;
    const { checkSentence, sentence } = DDBDescriptions.#checkReading(sentences, position);
    return DDBDescriptions.#RELEASE_CHECK_REGEX.test(sentence)
      && !DDBDescriptions.#NOT_RELEASE_CHECK_REGEX.test(checkSentence);
  }

  /** Two checks are the same property when they ask for the same roll against the same DC. */
  static checkKey(check: { abilities?: string[] | null; associated?: string[] | null; dc?: { formula?: string } | null }): string {
    const abilities = [...(check.abilities ?? [])].sort().join("+");
    const associated = [...(check.associated ?? [])].sort().join("+");
    return `${check.dc?.formula ?? ""}|${abilities}|${associated}`;
  }

  /**
   * Whichever of these matches sits earliest in the text, or null if none did.
   *
   * The saving throw a feature is ABOUT is the one its text states first. The two word orders
   * the parsers look for - "DC 15 Dexterity saving throw" (2014) and "Dexterity Saving Throw:
   * DC 15" (2024) - are printing conventions, not a precedence, so neither is preferred: a
   * trailing clause must not supply the primary save. A Behir's Swallow states the DC 18
   * Dexterity throw its victim makes to avoid being swallowed before the DC 14 Constitution throw
   * the behir makes to regurgitate, and the first is its save. A tie keeps the earlier argument.
   */
  static firstMatch(...matches: (RegExpMatchArray | null)[]): RegExpMatchArray | null {
    return matches.reduce((first: RegExpMatchArray | null, match) => {
      if (!match) return first;
      if (!first) return match;
      return (match.index ?? 0) < (first.index ?? 0) ? match : first;
    }, null);
  }

  // The damage expression the item parser uses.
  //
  // eslint-disable-next-line no-useless-escape
  static DAMAGE_EXPRESSION = /(?<prefix>(?:takes|taking|saving throw (?:\([\w ]*\) )?or take\s+)|(?:[\w]*\s+))(?:(?<flat>[0-9]+))?(?:\s*\(?(?<damageDice>[0-9]+d[0-9]+(?:\s*[-+]\s*(?:[0-9]+))*(?:\s+plus [^\)]+)?)\)?)\s*(?<type>[\w ]*?)\s*damage(?<start>\sat the start of|\son a failed save)?/gi;

  /**
   * Read damage out of rules text.
   *
   * `parts` is the damage the roll deals;
   * `otherParts` is everything the text describes as a separate calculation - an ongoing tick, or a second damage entry
   *    on a save-based effect once the first has been claimed.
   * `parseDice` decides whether dice strings are normalised through `utils.parseDiceString`, which the item parser
   *    only does when it has action data.
   */
  /**
   * Whether a damage match is dealt to objects rather than creatures: "The shock wave deals 100
   * thunder damage to all structures in contact with the ground", or a sentence whose subject is
   * the objects that take it ("Nonmagical objects in the area that aren't being worn or carried take
   * 44 (8d10) acid damage", "During this move, mundane objects ... take 14 (4d6) damage"). Such
   * damage is scenery for the table, and read as a creature's damage it lands on whichever save or
   * attack sits nearest.
   * @param {RegExpMatchArray} match a damage expression match, with its input and index
   * @returns {boolean} true when the match is aimed at objects or structures
   */
  static damagesObjectsOnly(match: RegExpMatchArray): boolean {
    if (match.input === undefined || match.index === undefined) return false;
    const after = match.input.slice(match.index + match[0].length, match.index + match[0].length + 60);
    if ((/^\s*to (?:all |any |each |every |the |nonmagical |unattended |other )*(?:objects?|structures?|buildings?)\b/i).test(after)) return true;
    // the match starts at its prefix, which holds the verb ("takes 44 (8d10)"); "worn or carried by
    // a creature" describes the objects, so it names no creature that takes the damage
    const lead = `${match.input.slice(match.input.lastIndexOf(".", match.index) + 1, match.index)}${match.groups?.prefix ?? ""}`
      .replace(/\bworn or carried by (?:a|any) creature\b/gi, "");
    return (/^\s*(?:[^,]*,\s*)?(?:(?:all|any|each|every|the|nonmagical|mundane|unattended|other)\s+)*(?:objects?|structures?)\b[^.]*\btakes?\b/i).test(lead)
      // "the object and what it strikes each take": whatever it strikes may be a creature
      && !(/\b(?:creatures?|targets?)\b|\bwhat (?:it|they) (?:strikes?|hits?)\b|\band (?:anything|whatever)\b/i).test(lead);
  }

  static parseDamageParts(text: string, { parseDice = true } = {}): {
    parts: I5eDamagePart[];
    otherParts: I5eDamagePart[];
  } {
    const parts: I5eDamagePart[] = [];
    const otherParts: I5eDamagePart[] = [];
    if (!text?.trim()) return { parts, otherParts };

    const description = utils.stripHtml(text).replace(/[–-–−]/g, "-");
    const matches = [...description.matchAll(DDBDescriptions.DAMAGE_EXPRESSION)];

    for (const dmg of matches) {
      if (!dmg.groups) continue; // the regex defines named groups, so this always exists
      let other = false;
      if (dmg.groups.prefix == "DC " || dmg.groups.type == "hit points by this") {
        continue;
      }
      if (DDBDescriptions.damagesObjectsOnly(dmg)) continue;
      // check for other
      if (dmg.groups.start && dmg.groups.start.trim() == "at the start of") other = true;
      const damage = dmg.groups.damageDice ?? dmg.groups.flat;

      // Make sure we did match a damage
      if (damage) {
        const includesDiceRegExp = /[0-9]*d[0-9]+/;
        const includesDice = includesDiceRegExp.test(damage);
        const finalDamage = (parseDice && includesDice)
          ? utils.parseDiceString(damage.replace("plus", "+"), "").diceString
          : damage.replace("plus", "+");

        const part = SystemHelpers.buildDamagePart({ damageString: finalDamage, type: dmg.groups.type, stripMod: false });

        // if this is a save based attack, and multiple damage entries, we assume any entry beyond the first is going into a second damage calculation
        // ignore if dmg[1] is "and" or "plus": "taking 13 (3d8) fire damage plus 13 (3d8) thunder damage on a
        // failed save" is one roll joined to the part before it
        if ((((dmg.groups.start ?? "").trim() == "on a failed save" && !["and", "plus"].includes((dmg.groups.prefix ?? "").trim()))
            || (dmg.groups.prefix && dmg.groups.prefix.includes("saving throw")))
          && parts.length >= 1
        ) {
          other = true;
        }
        // assumption here is that there is just one field added to versatile. this is going to be rare.
        if (other) {
          otherParts.push(part);
        } else {
          parts.push(part);
        }
      }
    }

    return { parts, otherParts };
  }

  static startOrEnd(text: string) {
    const re = /at the (start|end) of each/i;
    const match = text.match(re);
    if (match) {
      return match[1];
    } else {
      return undefined;
    }
  }

  /**
   * References that name the creature the effect is ON. "until the end of the
   * creature's next turn" anchors on the target.
   */
  static NEXT_TURN_TARGET_REFERENTS = [
    "it", "its", "the target", "the target's", "that target", "that target's",
    "the creature", "the creature's", "that creature", "that creature's",
    "their", "them", "the attacker", "the attacker's", "the victim", "the victim's",
  ];

  /**
   * References that name the creature the effect came FROM. DDB rules
   * text names the ACTING creature specifically ("the demilich's next turn",
   * "the ranger's", "the aberration's") while referring to the thing affected
   * generically ("the creature", "the target"). So any unrecognised POSSESSIVE
   * noun phrase is treated as the source; a reference that is neither generic nor
   * possessive yields no expiry. A named monster's own pronoun ("until the end of his next turn")
   * is the source too, as its text calls a target "it" or "the target".
   */
  static NEXT_TURN_SOURCE_REFERENTS = ["your", "the caster", "the summoner", "his", "her"];

  /** "the demilich's", "stokkvari's", "the boss' " - a possessive noun phrase. */
  static POSSESSIVE_REFERENT = /(?:'s|s')$/;

  /**
   * Parse a "until the start/end of X's next turn" clause, or "At the start of X's next turn, ...
   * the curse ends", into native `duration.expiry`.
   * Adjective-qualified generic referents ("the chosen creature's", "the hit creature's")
   * reduce to their first noun before lookup. Returns null when the referent is not recognised
   */
  static nextTurnExpiry(text: string): { expiry: T5eEffectExpiry; dae: string; special: string } | null {
    // real newlines and non-breaking spaces can break a clause that spans a line
    // the monster's own cooldown ("she can't take this action again until the start of her next
    // turn") is not how long the effect lasts
    const cleaned = utils.nameString(text).replace(/[\s\u00a0]+/g, " ")
      .replace(/\b(?:can't|cannot|can not) (?:take|use) this (?:action|bonus action|reaction|ability) again until the (?:end|start|beginning) of [^.,;:]{1,40}? next turn/gi, "");
    const re = /until the (?<point>end|start|beginning) of (?<whos>[^.,;:]{1,40}?) next turn/i;
    // "the target is cursed. At the start of the priest's next turn, the cursed target erupts ..., and
    // the curse ends"
    const endsAt = /\bAt the (?<point>end|start|beginning) of (?<whos>[^.,;:]{1,40}?) next turn,[^.]*\b(?:the|this) curse ends\b/i;
    const match = re.exec(cleaned) ?? endsAt.exec(cleaned);
    if (!match?.groups) return null;
    const found = DDBDescriptions.#nextTurnReferent(match);
    if (!found) return null;
    // a monster's own state comes first ("Bael can appear dreadful until the start of his next turn")
    // when a later clause gives the target's ("... frightened until the start of the creature's next
    // turn"); "The target is frightened of her until the end of her next turn" is the target's own
    const firstSentence = cleaned.slice(cleaned.lastIndexOf(". ", match.index) + 1, match.index);
    if (["his", "her"].includes(found.referent) && !(/\b(?:targets?|creatures?)\b/i).test(firstSentence)) {
      const later = [...cleaned.slice(match.index + match[0].length).matchAll(new RegExp(re.source, "gi"))]
        .map((entry) => DDBDescriptions.#nextTurnReferent(entry))
        .find((entry) => entry && !entry.source);
      if (later) return later.result;
    }
    return found.result;
  }

  /** The expiry one "until the start/end of X's next turn" clause gives, with its referent. */
  static #nextTurnReferent(match: RegExpExecArray | RegExpMatchArray): {
    referent: string;
    source: boolean;
    result: { expiry: T5eEffectExpiry; dae: string; special: string };
  } | null {
    if (!match.groups) return null;
    const point = match.groups.point === "end" ? "End" : "Start";
    const referent = match.groups.whos.toLowerCase().trim();
    // "the chosen/hit/frightened creature's" -> "the creature's"
    const generic = referent.replace(
      /^(the|that) \w+ (creature'?s?|target'?s?)$/,
      (_m, article, noun) => `${article} ${noun}`,
    );

    let source: boolean;
    if (DDBDescriptions.NEXT_TURN_TARGET_REFERENTS.includes(generic)) source = false;
    else if (DDBDescriptions.NEXT_TURN_SOURCE_REFERENTS.includes(referent.replace(DDBDescriptions.POSSESSIVE_REFERENT, ""))) source = true;
    else if (DDBDescriptions.POSSESSIVE_REFERENT.test(referent)) source = true;
    else return null;

    const dae = `turn${point}${source ? "Source" : ""}`;
    const expiry = (source ? `source${point}` : `target${point}`) as T5eEffectExpiry;
    return { referent, source, result: { expiry, dae, special: match[0] } };
  }

  static getDuration(text: string, returnDefault = true, generateSpecial = true) {
    const defaultDurationSeconds = 60;
    const result: {
      type: string | null;
      seconds: number | null;
      rounds: number | null;
      minutes: number | null;
      days: number | null;
      years: number | null;
      months: number | null;
      turns: number | null;
      hours: number | null;
      special: string;
      value: string | null;
      units: string;
      dae: string[];
      expiry: T5eEffectExpiry | null;
    } = {
      type: returnDefault ? "second" : null,
      seconds: returnDefault ? defaultDurationSeconds : null,
      rounds: returnDefault ? (defaultDurationSeconds / 6) : null,
      minutes: null,
      days: null,
      years: null,
      months: null,
      turns: null,
      hours: null,
      special: "",
      value: null,
      units: "inst",
      dae: [],
      expiry: null,
    };
    const re = /for (\d+) (minute|hour|round|turn|day|month|year)/;
    // the 2024 repeat-save wording caps the effect without a "for": "it repeats the save at the end
    // of each of its turns ... After 1 minute, it succeeds automatically"
    const capped = /\bAfter (\d+) (minute|hour|round|turn|day|month|year)s?, (?:it|the target|the creature|that creature|they) succeeds? automatically/i;
    // "The target succeeds automatically after 1 minute" puts the cap last
    const cappedAfter = /\b(?:it|the target|the creature|that creature|they) succeeds? automatically after (\d+) (minute|hour|round|turn|day|month|year)s?\b/i;
    // the cap is only the end of a repeating save, never an unrelated automatic success
    const match = text.match(re)
      ?? ((/\brepeats? the sav(?:e|ing throw)\b|\bending the (?:effect|condition)\b/i).test(text)
        ? (text.match(capped) ?? text.match(cappedAfter))
        : null);
    if (match) {
      let seconds = parseInt(match[1]);
      const unit = match[2].toLowerCase();
      result.type = unit;
      result.units = unit;
      result.value = match[1];
      switch (unit) {
        case "minute": {
          result.minutes = parseInt(match[1]);
          seconds *= 60;
          break;
        }
        case "hour": {
          result.hours = parseInt(match[1]);
          seconds *= 60 * 60;
          break;
        }
        case "round": {
          seconds *= 6;
          result.rounds = parseInt(match[1]);
          break;
        }
        case "turn": {
          // a turn ends no later than its round, so it counts as six seconds of elapsed time
          seconds *= 6;
          result.turns = parseInt(match[1]);
          break;
        }
        case "day": {
          result.days = parseInt(match[1]);
          seconds *= 60 * 60 * 24;
          break;
        }
        case "year": {
          result.years = parseInt(match[1]);
          seconds *= 60 * 60 * 24 * 365;
          break;
        }
        case "month": {
          result.months = parseInt(match[1]);
          seconds *= 60 * 60 * 24 * 30;
          break;
        }
        // no default
      }

      result.seconds = seconds;
      return result;
    }


    if (!generateSpecial) return result;

    const nextTurn = DDBDescriptions.nextTurnExpiry(text);
    if (nextTurn) {
      result.type = "special";
      result.units = "spec";
      result.seconds = 6;
      result.rounds = 1;
      result.special = nextTurn.special;
      result.expiry = nextTurn.expiry;
      result.dae = [nextTurn.dae];

      return result;
    }
    return result;
  }

  /**
   * Merge a DAE special duration parsed from a dcParser match tail into an effect.
   *
   * Serves the public `DDBEffectHelper.getSpecialDuration` API; the parser does not call it.
   *
   * Note that `dcParser`'s trailing capture is lazy-optional (`(.*)??`),
   * so `match[7]` is always undefined for matches produced by that regex;
   * only an external caller supplying its own match can reach the classification
   * below, which follows `nextTurnExpiry`'s rules for whose turn a duration counts
   * ("the target's next turn" is not the caster's).
   */
  static addSpecialDurationFlagsToEffect(effect: I5eEffectData, match: any) {
    const durations: string[] = [];
    const tail = match?.[7];
    if (typeof tail === "string" && tail !== "") {
      const parsed = DDBDescriptions.nextTurnExpiry(tail);
      if (parsed) durations.push(parsed.dae);
    }

    const currentSpecialDurations: TDAESpecialDuration[] = foundry.utils.getProperty(effect, "flags.dae.specialDuration") as TDAESpecialDuration[] ?? [];
    const specialDurations = utils.addArrayToProperties(currentSpecialDurations, durations);
    foundry.utils.setProperty(effect, "flags.dae.specialDuration", specialDurations);
    return effect;
  }

  /**
   * A condition a grapple carries with it, in the 2024 ("has the Restrained condition until the
   * grapple ends", "Until the grapple ends, the target has the Restrained condition") and 2014
   * ("Until this grapple ends, the target is restrained") phrasings; "is suffocating" reads the
   * same way. DDB's own condition markup arrives as "id;label" ("suffocation;suffocating").
   */
  /** The condition words the dcParser's strict patterns accept, so a lazy scan skips "pushed" for "prone". */
  static #CONDITION_WORDS = "blinded|charmed|cursed|deafened|frightened|grappled|incapacitated|invisible|paralyzed|petrified|poisoned|prone|restrained|stunned|unconscious";

  static GRAPPLE_RIDERS = [
    /(?:has the (?<a>\w+)(?: and (?<a2>\w+))? conditions?|is (?:also )?(?:\w+;)?(?<b>\w+))(?: and [^.]*)? until (?:the|this) grapple ends/i,
    /Until (?:the|this) grapple ends, the (?:target|creature) (?:has the (?<a>\w+)(?: and (?<a2>\w+))? conditions?|is (?:also )?(?:\w+;)?(?<b>\w+))/i,
  ];

  /** The condition an "Until the X ends" noun stands for. */
  static #NOUN_CONDITIONS: Record<string, string> = {
    curse: "cursed",
    grapple: "grappled",
    poison: "poisoned",
  };

  /** The noun a condition's own "Until the X ends" names: "Until the curse ends, the target has the Charmed and Poisoned conditions". */
  static #CONDITION_NOUNS: Record<string, string> = {
    cursed: "curse",
  };

  /**
   * Conditions that come with the parsed one and last as long as it does, so they ride on its
   * effect: "While Grappled, the target has the Restrained condition", "While charmed in this way,
   * the target has the incapacitated condition", "is paralyzed while poisoned in this way", a
   * joined pair ("has the Blinded and Restrained conditions", "is blinded and restrained"), and the
   * grapple's "until the grapple ends".
   */
  static getRiderStatusEffects({ text, condition, includeConditional = false }: { text: string; condition: string; includeConditional?: boolean }): string[] {
    const name = condition.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const subject = "(?:the target|a creature|the creature|it|they|the affected creature)";
    const riders: (string | undefined)[] = [];
    // "If the saving throw fails by 5 or more, the target also has the Unconscious condition while
    // Poisoned in this way" applies to some targets only, so it is not a rider of every Poisoned
    const conditional = (match: RegExpExecArray) => {
      const start = Math.max(text.lastIndexOf(".", match.index), 0);
      return (/\bfails?\b[^.]*\bby \d+ or more\b/i).test(text.slice(start, match.index + match[0].length));
    };
    const read = (regex: RegExp): RegExpExecArray | null => {
      const match = regex.exec(text);
      return match?.groups && (includeConditional || !conditional(match)) ? match : null;
    };
    // "While Restrained, the target is suffocating" beside "While Grappled, the target has the Restrained condition";
    // a pair rides together ("While cursed, the target has the Blinded and Deafened conditions"); "While it is
    // Charmed, it has the Stunned condition" names the subject first
    const noun = DDBDescriptions.#CONDITION_NOUNS[condition.toLowerCase()];
    const whileLead = `While (?:${subject} is )?${name}(?: in this way)?`;
    const lead = noun ? `(?:${whileLead}|Until the ${noun} ends)` : whileLead;
    const whileMatch = read(new RegExp(`${lead}, ${subject} (?:also )?(?:has the (?<a>\\w+)(?: and (?<a2>\\w+))? conditions?|is (?:also )?(?:\\w+;)?(?<b>\\w+)(?: and (?<b2>\\w+))?)`, "i"));
    if (whileMatch?.groups) riders.push(whileMatch.groups.a ?? whileMatch.groups.b, whileMatch.groups.a2 ?? whileMatch.groups.b2);
    const afterMatch = read(new RegExp(`(?:has the (?<a>\\w+) condition|is (?:also )?(?<b>\\w+)) while ${name} in this way`, "i"));
    if (afterMatch?.groups) riders.push(afterMatch.groups.a ?? afterMatch.groups.b);
    // "The charmed target is stunned", "The grappled target is also restrained", only opening a
    // sentence: "If the Frightened target is cursed", "Whenever the charmed target is unconscious"
    // and "After three rounds, the charmed target is stunned" are states or later outcomes. Every
    // such sentence is read, so "The Charmed creature is Friendly" does not hide a later one. A
    // paragraph's or list item's opening tag, or a line break, starts a sentence too; a label's colon
    // does not, plain or emphasised ("<strong>Second Failure:</strong> The charmed target has the
    // Stunned condition" is a later stage).
    const theRegex = new RegExp(`(?:^|[.!?]\\s*|<(?:p|li|div|br)\\b[^>]*>\\s*|\\n\\s*)The ${name} (?:target|creature) (?:has the (?<a>\\w+) condition|is (?:also )?(?<b>\\w+))`, "gi");
    for (let theMatch = theRegex.exec(text); theMatch; theMatch = theRegex.exec(text)) {
      if (theMatch.groups && (includeConditional || !conditional(theMatch))) riders.push(theMatch.groups.a ?? theMatch.groups.b);
    }
    // "have the poisoned and paralyzed conditions", "is blinded and restrained", "or be deafened and
    // stunned", "be knocked prone and stunned"; a word after "and" that is no condition ("be
    // grappled and pulled") is dropped below. The pair is read in the sentence that first names the
    // condition: a later save's pair ("On a failed save, a creature ... is knocked prone and
    // restrained") does not ride on an earlier save's lone condition ("or be knocked prone").
    const pairRegex = new RegExp(`(?:the (?<a1>\\w+) and ${name} conditions|the ${name} and (?<a2>\\w+) conditions|\\b(?:is|be) (?:knocked )?${name} and (?<b>\\w+)\\b)`, "gi");
    const firstMention = new RegExp(`\\b${name}\\b`, "i").exec(text);
    const sentenceEnd = /[.!?](?=\s|<|[A-Z]|$)/g;
    let pairStart = 0;
    let pairEnd = text.length;
    if (firstMention) {
      for (let end = sentenceEnd.exec(text); end; end = sentenceEnd.exec(text)) {
        if (end.index < firstMention.index) {
          pairStart = end.index + 1;
        } else {
          pairEnd = end.index + 1;
          break;
        }
      }
    }
    pairRegex.lastIndex = pairStart;
    const pairFound = pairRegex.exec(text);
    const pairMatch = pairFound?.groups && pairFound.index < pairEnd && (includeConditional || !conditional(pairFound)) ? pairFound : null;
    if (pairMatch?.groups) riders.push(pairMatch.groups.a1 ?? pairMatch.groups.a2 ?? pairMatch.groups.b);
    if (condition.toLowerCase() === "grappled") {
      const rider = DDBDescriptions.GRAPPLE_RIDERS.map((regex) => regex.exec(text)).find((match) => match?.groups);
      if (rider?.groups) riders.push(rider.groups.a ?? rider.groups.b, rider.groups.a2);
    }
    const own = DDBDescriptions.getConditionInfo(condition).condition;
    // a failed lookup still echoes the word ("is poisoned and also ..."), so only successes count
    const statuses = riders
      .filter((rider): rider is string => !!rider)
      .map((rider) => DDBDescriptions.getConditionInfo(rider))
      .filter((info) => info.success && !!info.condition && info.condition !== own)
      .map((info) => info.condition as string);
    return [...new Set(statuses)];
  }

  /** A parsed condition for one word of a clause, with the clause's riders and duration. */
  static conditionStatusFor(word: string, clause: string): IParseStatusConditionResult | null {
    const info = DDBDescriptions.getConditionInfo(word);
    if (!info.success || !info.condition) return null;
    const result: IParseStatusConditionResult = {
      success: true,
      check: false,
      save: { dc: { formula: "", calculation: "" }, ability: null },
      condition: info.condition,
      group4: info.group4,
      group4Condition: info.group4Condition,
      conditionName: info.conditionName,
      duration: { value: null, units: null },
      specialDurations: [],
      expiry: null,
      match: null,
      riderStatuses: DDBDescriptions.getRiderStatusEffects({ text: clause, condition: word, includeConditional: true }),
    };
    const duration = DDBDescriptions.getDuration(clause, false);
    if (duration.type && duration.value !== null) {
      const normalised = AutoEffects.toEffectDuration(duration.value, duration.units);
      result.duration.value = normalised.value;
      result.duration.units = normalised.units;
    }
    result.specialDurations = duration.dae ?? [];
    result.expiry = duration.expiry;
    return result;
  }

  /**
   * The speed penalty a feature puts on its target: "the target's Speed decreases by 10 feet until
   * the end of its next turn", "its Speed is halved", "has its speed halved", "its speed is reduced
   * to 0". The subject must be the target's (a monster slowing itself names itself), and a sentence
   * about a success is skipped: "On a successful save, ... its speed isn't reduced", and a penalty
   * that lands on a success as well needs an effect the failure does not gate. A repeat save's
   * "ending the effect on a success" is no success sentence. A sentence led by "Until the curse
   * ends," or "While Grappled," ties the penalty to that condition. "Must succeed ... or have its
   * speed reduced to 0" reads as "its speed is reduced to 0". A penalty with no duration of its own
   * takes a repeat save's automatic-success cap from the sentences after it.
   */
  static speedReduction(text: string): IDDBSpeedReduction | null {
    const plain = utils.nameString(text);
    const named = "(?:the target|the creature|each creature|that creature|a creature|the affected creature)['’]s";
    const regex = new RegExp(`(?<subject>${named}|\\bits|\\btheir) (?:walking )?speed (?:(?:decreases|is reduced|is lowered|(?<=\\b(?:has|have) (?:its|their) (?:walking )?speed )reduced) by (?<feet>\\d+) (?:feet|ft)|(?:is |becomes |(?<=\\b(?:has|have) (?:its|their) (?:walking )?speed ))(?<halved>halved)|(?:is reduced to|decreases to|becomes|drops to|is|(?<=\\b(?:has|have) (?:its|their) (?:walking )?speed )reduced to) (?<zero>0)\\b)`, "i");
    const sentences = plain.split(/(?<=[.!?])\s+/);
    for (const [index, sentence] of sentences.entries()) {
      // a success's clause, and a second stage ("Second Failure: The creature's Speed is halved")
      if ((/success|^(?:Second|Third) Failure:/i).test(sentence.replace(DDBDescriptions.#REPEAT_SAVE_END, ""))) continue;
      const match = regex.exec(sentence);
      if (!match?.groups) continue;
      const before = sentence.slice(0, match.index);
      // "can't use this trait if its speed is 0": a condition the text checks for
      if ((/\b(?:if|when|whenever|unless)\b[^,;]*$/i).test(before)) continue;
      // "Whichever creature loses the contested Strength check has its speed reduced to 0": either
      // side of a contest, which no save or attack of the feature decides
      if ((/\bcontested\b/i).test(before)) continue;
      // "its" is the target's only where the sentence has a target, a failure or a save; "If the
      // hertilod takes lightning damage, its speed is halved" is the monster slowing itself
      if (!new RegExp(named, "i").test(match.groups.subject)
        && !(/\b(?:target|creature|Failure:|fail(?:s|ed)?\b|saving throw)/i).test(before)) continue;
      const { feet, halved } = match.groups;
      const own = DDBDescriptions.getDuration(sentence, false);
      const duration = own.seconds || own.expiry ? own : DDBDescriptions.#laterSaveCap(sentence, sentences.slice(index + 1)) ?? own;
      return {
        mode: feet ? "bonus" : "multiplier",
        value: feet ? `-${feet}` : halved ? "0.5" : "0",
        ridesOn: DDBDescriptions.#leadCondition(sentence),
        seconds: duration.seconds,
        expiry: duration.expiry,
      };
    }
    return null;
  }

  /**
   * The conditions a trait gives Advantage on saving throws against: "saving throws you make to
   * avoid or end the Charmed condition", "against being charmed or frightened", "against the
   * charmed and frightened conditions", "made to avoid having the Prone condition", "that you make
   * to end the Grappled condition", also after another roll ("advantage on initiative rolls and
   * saving throws against being charmed or frightened", "on ability checks and saving throws made to
   * escape a grapple or saving throws to avoid being paralyzed or restrained"). A 2014 "against
   * poison" is poison generally, so `poison` is set beside the Poisoned status. Disadvantage,
   * Advantage on one ability's saves (Danger Sense), and spells, illusions or disease (no status to
   * test) give nothing. AC5e can only test the save that
   * would impose a condition, so a save made only to end one (Powerful Build's Grappled) gives
   * nothing either.
   */
  static saveAdvantageConditions(text: string): { statuses: string[]; poison: boolean } {
    const plain = utils.nameString(text.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
    const statuses = new Set<string>();
    let poison = false;
    const words = new RegExp(`\\b(?:${DDBDescriptions.#CONDITION_WORDS})\\b|\\bpoison\\b(?! damage)`, "gi");
    for (const sentence of plain.split(/(?<=[.!?])\s+/)) {
      const match = (/\badvantage on (?:(?:ability checks|initiative rolls) (?:and|or) )?(?:all )?saving throws? (?<clause>(?:(?:that )?you make |made )?(?:to (?:avoid|resist|end|escape)|against)[^.;]*?)(?=,? (?:and|but) (?:you|have)\b|[.;]|$)/i).exec(sentence);
      if (!match?.groups || !(/\b(?:avoid|against|resist)/i).test(match.groups.clause)) continue;
      for (const word of match.groups.clause.matchAll(words)) {
        const lower = word[0].toLowerCase();
        if (lower === "poison") poison = true;
        statuses.add(lower === "poison" ? "poisoned" : lower);
      }
    }
    return { statuses: [...statuses], poison };
  }

  /** The condition a sentence led by "Until the curse ends," or "While Grappled," ties its penalty to. */
  static #leadCondition(sentence: string): string | null {
    const lead = (/^(?:Until (?:the|this) (?<noun>curse|grapple|poison) (?:ends|is ended)|While (?:(?:the|a) (?:target|creature) is )?(?<word>\w+)(?: (?:in )?this way| by this (?:effect|poison|attack|curse))?),/i).exec(sentence);
    const leadWord = lead?.groups?.noun
      ? DDBDescriptions.#NOUN_CONDITIONS[lead.groups.noun.toLowerCase()]
      : lead?.groups?.word;
    const ridesOn = leadWord ? DDBDescriptions.getConditionInfo(leadWord) : null;
    return ridesOn?.success ? ridesOn.condition : null;
  }

  /**
   * A feature taking its target's Reactions away: "the target can't take Reactions until the start
   * of its next turn", "it can't use reactions, its speed is halved", "or be unable to use
   * reactions", "can't take a Bonus Action or Reaction". As with speedReduction the subject must be
   * the target's and a success's sentence is skipped. A plural "Dexterity saving throws" is no save
   * cue: "the tortle is prone, ... has disadvantage on Dexterity saving throws, it can't take
   * reactions" is the monster in its shell. "If the target can't take a reaction, it takes ..." and
   * "If no creatures are within reach, or the target can't take a reaction, it takes ..." are
   * conditions the text checks for. "The charmed target ... can't take reactions" rides on Charmed.
   */
  static noReactions(text: string): IDDBNoReactions | null {
    const loses = "(?:(?:can't|cannot|can not) (?:take|use) (?:a |any )?(?:(?:bonus )?actions? or )?reactions?\\b|\\b(?:is|be|are) unable to (?:take|use) reactions\\b|\\bcan take no reactions\\b|\\bloses? the ability to (?:take|use) reactions\\b)";
    const found = DDBDescriptions.#targetPenalty(text, loses);
    return found ? found.penalty : null;
  }

  /**
   * A feature stopping its target's healing for a while: "the target can't regain hit points until
   * the start of the priest's next turn", "Creatures within 60 feet of the mummy lord ... can't
   * regain hit points until the end of the mummy lord's next turn", "While poisoned in this way, the
   * target can't regain hit points" (riding on Poisoned). Read as noReactions reads a lost Reaction.
   * Healing with a way round it ("except by magical means", "unless it is underwater", "from that
   * corpse again") is left to the GM.
   */
  static noHealing(text: string): IDDBNoReactions | null {
    const loses = "(?:can't|cannot|can not) regain (?:hit points|HP)\\b(?! from\\b)(?![^.]*\\b(?:except|unless)\\b)";
    const found = DDBDescriptions.#targetPenalty(text, loses);
    if (!found) return null;
    const { penalty, before } = found;
    // only some of the targets ("A target reduced to 0 hit points by this damage becomes stable but
    // can't regain hit points") or the monster's revived allies ("These creatures return to life ...,
    // but they can't regain hit points")
    if ((/\breduced to 0 hit points\b|\breturns? to life\b/i).test(before)) return null;
    // an aura with no end of its own ("Creatures within 60 feet of the dracolich can't regain Hit
    // Points", "Creatures in the Line ...") holds only while a creature is inside it
    const untimed = !penalty.ridesOn && !penalty.seconds && !penalty.expiry;
    if (untimed && (/\b(?:within \d+ (?:feet|ft\.?) of|in (?:the|that|its) (?:line|aura|area|emanation|cloud|zone))\b/i).test(before)) return null;
    return penalty;
  }

  /**
   * A feature giving its target Disadvantage on every attack roll for a while: "Until the start of
   * the alpengrendel's next turn, the target's Speed is halved, and it has Disadvantage on attack
   * rolls". Read as noReactions reads a lost Reaction. Disadvantage only on attacks against someone
   * ("has Disadvantage on attack rolls against the hag", "made against creatures other than the
   * wight") is not every attack, and a list the monster picks from ("attack rolls, ability checks,
   * or saving throws (the deity's choice)") is not all of them, so both are left out. Ability checks
   * and saving throws in the same list ("Disadvantage on attack rolls and saving throws") are read
   * too, unless a "that" narrows them ("ability checks that rely on sight").
   */
  static attackDisadvantage(text: string): (IDDBNoReactions & { checks: boolean; saves: string[]; deathSaves: boolean }) | null {
    const list = "\\b(?:has|have) Disadvantage on attack rolls\\b(?! (?:made )?against\\b)(?![^.]*\\bchoice\\b)";
    const found = DDBDescriptions.#targetPenalty(text, list);
    if (!found) return null;
    const { penalty, after } = found;
    // the roll list of the penalty's own clause, which ends where it moves on to when or how long
    const rolls = after.split(/\b(?:until|for|while|made|before|as|unless)\b/i)[0];
    // "ability checks, and saving throws that use Strength" narrows the whole list
    const narrowed = (/\bthat\b/i).test(rolls);
    const abilities = DDBDescriptions.SAVE_ABILITY_NAMES;
    // "Dexterity saving throws" is that ability's saves only
    const named = new RegExp(`\\b((?:(?:${abilities})(?:,? (?:and|or) |, )?)+) saving throws\\b`, "i").exec(rolls);
    const allSaves = !narrowed && !named && (/\bsaving throws\b/i).test(rolls);
    const saves = narrowed
      ? []
      : named
        ? DDBDescriptions.saveAbilityKeys(...(named[1].match(new RegExp(abilities, "gi")) ?? []))
        : allSaves ? DICTIONARY.actor.abilities.map((ability) => ability.value) : [];
    return {
      ...penalty,
      // "Strength ability checks" or "Wisdom (Perception) checks" are not every check
      checks: !narrowed && !new RegExp(`\\b(?:${abilities})(?: \\([\\w ]+\\))? (?:ability )?checks\\b`, "i").test(rolls)
        && (/\bability checks\b/i).test(rolls),
      saves,
      deathSaves: allSaves,
    };
  }

  /**
   * A feature giving its target Disadvantage on saving throws for a while, with no attack rolls in
   * the list: every save ("the target has disadvantage on saving throws until the start of the soul
   * monger's next turn") or the abilities it names ("the target has disadvantage on Wisdom saving
   * throws until the end of the skum's next turn"), as `saves`. Read as noReactions reads a lost
   * Reaction. Saves against or for something in particular ("against spells", "to maintain
   * Concentration", "that use Intelligence"), a list with ability checks and one the monster picks
   * from are left out.
   */
  static saveDisadvantage(text: string): (IDDBNoReactions & { saves: string[]; deathSaves: boolean }) | null {
    const guard = "(?! (?:against|to|made|that|for|and ability|or)\\b)(?![^.]*\\bchoice\\b)";
    const all = DDBDescriptions.#targetPenalty(text, `\\b(?:has|have) Disadvantage on (?:all )?saving throws\\b${guard}`);
    if (all) return { ...all.penalty, saves: DICTIONARY.actor.abilities.map((ability) => ability.value), deathSaves: true };
    // a list of curse options ("one of the following effects of the hag's choice") puts each
    // ability's penalty in a different option
    if ((/\bone of the following\b/i).test(text)) return null;
    const abilities = DDBDescriptions.SAVE_ABILITY_NAMES;
    const listed = `(?:(?:${abilities})(?:,? (?:and|or) |, )?)+`;
    const found = DDBDescriptions.#targetPenalty(text, `\\b(?:has|have) Disadvantage on ${listed} saving throws\\b${guard}`);
    // "Creatures that are cursed by the knight (see Pact Saber) have ...": the curse, and its
    // penalty, come from the feature named
    if (!found || (/\(see [^)]+\)/i).test(found.before)) return null;
    const names = new RegExp(`Disadvantage on (${listed}) saving throws`, "i").exec(found.matched)?.[1] ?? "";
    const saves = DDBDescriptions.saveAbilityKeys(...(names.match(new RegExp(abilities, "gi")) ?? []));
    return saves.length > 0 ? { ...found.penalty, saves, deathSaves: false } : null;
  }

  /**
   * A sentence end with no space after it, where `textContent` joined two paragraphs ("psychic
   * damage.On its turn", a numbered option "damage dealt.4: Blazing Boon"), for a space to be put
   * back before splitting into sentences.
   */
  static GLUED_SENTENCE = /(?<=[a-z0-9)][.!?])(?=[A-Z]|\d+: [A-Z])/g;

  /**
   * The target's penalty a sentence names with `loses`, its duration and any condition it rides on,
   * with the rest of that sentence after the match.
   */
  /** Who a penalty is put on, when a sentence names them: "the target", "each creature". */
  static #PENALTY_SUBJECTS = "the target|the creature|each creature|that creature|a creature|the affected creature|an affected creature";

  /**
   * Where a penalty's clause ends in the rest of its sentence: at a semicolon, or at a clause about
   * its subject that is no more of the same penalty ("; it has Advantage on saving throws until
   * ...", ", and that creature has ..."), whose duration is not the penalty's either. ", and it has
   * Disadvantage on ..." goes on with it.
   */
  static #penaltyClauseEnd(): RegExp {
    return new RegExp(`;|,? (?:and |but )?(?:${DDBDescriptions.#PENALTY_SUBJECTS}|it|they) (?:has|have|is|are|can|must)\\b(?! Disadvantage\\b)`, "i");
  }

  /**
   * The sentence giving a target a condition: "Failure: The target ... has the Poisoned condition",
   * "must succeed on a ... saving throw or become poisoned", "Failure: It becomes Poisoned". One
   * that only checks for it ("If the target is Poisoned, ...") gives nothing. Sentences glued with no
   * space ("throw.On a success") are split first.
   */
  static conditionGivenSentence(text: string, condition: string): string | null {
    const gives = new RegExp(`(?:\\b(?:target|creature|saving throw)\\b|\\bFailure:)[^.]*\\b(?:has the|have the|becomes?|be|is) ${condition}\\b`, "i");
    const sentences = text.replace(/(?<=[a-z0-9)][.!?])(?=[A-Z])/g, " ").split(/(?<=[.!?])\s+/);
    return sentences.find((sentence) => {
      const given = gives.exec(sentence);
      // the condition inside the "If ..." clause itself, not a sentence that opens with one ("If the
      // target is a creature, it must succeed on ... or become poisoned")
      return given && !(/\b(?:if|when|whenever|unless|while)\b[^,]*$/i).test(sentence.slice(0, given.index + given[0].length - condition.length));
    }) ?? null;
  }

  /** A repeat save's end ("ending the effect on itself on a success"), which is no success clause. */
  static #REPEAT_SAVE_END = /,? ending the (?:effect|condition)(?: on (?:itself|themselves))? on a success\b/gi;

  /**
   * The cap a repeating save puts on a penalty from the sentences after it, up to the next save
   * label or saving throw: "It repeats the save at the end of each of its turns ... After 1 minute,
   * it succeeds automatically". Only the cap is read, never another duration in those sentences.
   * Null when those sentences hold no cap, or when neither they nor the penalty's sentence name a
   * repeat save.
   */
  static #laterSaveCap(sentence: string, later: string[]): ReturnType<typeof DDBDescriptions.getDuration> | null {
    const rest = later.join(" ").split(/\b(?:Success|Failure or Success|(?:First |Second |Third |Subsequent )?Failures?):|\b\w+ Saving Throw:/)[0];
    const cap = (/\bAfter (\d+) (minute|hour|round|turn|day|month|year)s?, (?:it|the target|the creature|that creature|they) succeeds? automatically\b/i).exec(rest)
      ?? (/\b(?:it|the target|the creature|that creature|they) succeeds? automatically after (\d+) (minute|hour|round|turn|day|month|year)s?\b/i).exec(rest);
    if (!cap) return null;
    // the cap ends a repeating save, which the penalty's sentence or those after it must name
    if (!(/\brepeats? the sav(?:e|ing throw)\b|\bending the (?:effect|condition)\b/i).test(`${sentence} ${rest}`)) return null;
    return DDBDescriptions.getDuration(`for ${cap[1]} ${cap[2].toLowerCase()}`, false);
  }

  static #targetPenalty(text: string, loses: string): { penalty: IDDBNoReactions; after: string; before: string; matched: string } | null {
    const plain = utils.nameString(text).replace(DDBDescriptions.GLUED_SENTENCE, " ");
    const named = `(?:${DDBDescriptions.#PENALTY_SUBJECTS})`;
    const regex = new RegExp(`(?:(?<subject>${named}|\\bit|\\bthey)(?: also)? )?${loses}`, "i");
    let read = "";
    const sentences = plain.split(/(?<=[.!?])\s+/);
    for (const [index, sentence] of sentences.entries()) {
      const earlier = read;
      read += ` ${sentence}`;
      if ((/success|^(?:Second|Third) Failure:/i).test(sentence.replace(DDBDescriptions.#REPEAT_SAVE_END, ""))) continue;
      const match = regex.exec(sentence);
      if (!match) continue;
      const before = sentence.slice(0, match.index);
      if ((/\b(?:if|when|whenever|unless)\b[^,;]*$/i).test(before)) continue;
      // someone other than the target: "any creature holding the object has Disadvantage", "All
      // creatures that can see the blindheim have disadvantage" ("All creatures in the cone" are the
      // targets); not when they make a save for it first ("Each creature that can see the eyes must
      // succeed on ... or have Disadvantage")
      if (!match.groups?.subject && (/\b(?:any|other) creatures?\b(?:(?!\b(?:must|saving throw|saves?)\b)[^,;])*$|\bcreatures? (?:holding|wielding|carrying|touching|(?:that|who) (?:can )?see)\b(?:(?!\b(?:must|saving throw|saves?)\b)[^,;])*$/i).test(before)) continue;
      // the monster's own penalty: "the sorrowsworn has disadvantage on attack rolls if ...", "the
      // target takes 7 Psychic damage but the hollow knight has Disadvantage" ("the cloud" in "Each
      // creature within the cloud has" is no subject: it opens no clause; "the frightened target" is
      // the target)
      if (!match.groups?.subject && (/(?:^|[,;:]\s*|\b(?:and|but|while|whereas|then)\s+)the (?:(?!targets?\b|creatures?\b)[\w'’-]+ ){1,3}$/i).test(before)) continue;
      // a penalty that waits on a count with no save of its own: "While missing half or less of its
      // eyes, the target has ...", "If the same creature is hit twice ..., they have ...". "If the
      // target is hit three times ..., the target must succeed on a ... saving throw or" is the
      // save's; a save only named in the penalty ("Disadvantage on attack rolls and Dexterity
      // saves") or counted by the lead ("If the target fails its saving throw three times,") is not
      // one
      const lead = (/^(?:If|While|When|Whenever)\b[^,]*,/i).exec(sentence)?.[0];
      if (lead && lead.length <= match.index && (/\b(?:twice|times|half|or (?:less|fewer|more))\b/i).test(lead)
        && !(/\bsaving throw\b|\bsaves?\b/i).test(before.slice(lead.length))) continue;
      const rest = sentence.slice(match.index + match[0].length);
      const after = rest.split(DDBDescriptions.#penaltyClauseEnd())[0];
      if ((/^(?:If|When|Whenever|Unless)\b/i).test(sentence) && (/^,\s*(?:it|they|the target|the creature|that creature)\b/i).test(rest)) continue;
      // "Failure: The target ... has the Poisoned condition. While Poisoned, it can't ..." is the
      // target's condition, named in an earlier sentence
      const leadStatus = DDBDescriptions.#leadCondition(sentence);
      const targetsCondition = !!leadStatus && DICTIONARY.conditions.some((condition) => condition.foundry === leadStatus && condition.ddbId !== null)
        && DDBDescriptions.conditionGivenSentence(earlier, leadStatus) !== null;
      if (!new RegExp(named, "i").test(match.groups?.subject ?? "") && !targetsCondition
        && !(/\b(?:target|creature|Failure:|fail(?:s|ed)?\b|saving throw\b(?!s))/i).test(before)) continue;
      // "made before the start of the songweaver's next turn" ends as "until the start of" does
      const own = `${sentence.slice(0, match.index + match[0].length)}${after}`;
      const clause = DDBDescriptions.getDuration(own.replace(/\bbefore the (start|end) of\b/i, "until the $1 of"), false);
      const duration = clause.seconds || clause.expiry ? clause : DDBDescriptions.#laterSaveCap(own, sentences.slice(index + 1)) ?? clause;
      // "The cursed target can't ...", "A creature cursed in this way takes ... and can't ..."
      const subjectWord = (/^The (\w+) (?:target|creature)\b/i).exec(sentence)?.[1]
        ?? (/^(?:A|The|Each) (?:creature|target) (\w+) (?:in this way|by this \w+)\b/i).exec(sentence)?.[1];
      const subjectCondition = subjectWord ? DDBDescriptions.getConditionInfo(subjectWord) : null;
      // "Creatures under this curse have disadvantage" lasts as long as the curse
      const underNoun = (/\bunder (?:this|the|that) (\w+)\b[^,;]*$/i).exec(before)?.[1]?.toLowerCase();
      const underCondition = underNoun ? DDBDescriptions.#NOUN_CONDITIONS[underNoun] ?? null : null;
      return {
        penalty: {
          ridesOn: DDBDescriptions.#leadCondition(sentence) ?? underCondition
            ?? (subjectCondition?.success ? subjectCondition.condition : null),
          seconds: duration.seconds,
          expiry: duration.expiry,
        },
        after,
        before,
        matched: match[0],
      };
    }
    return null;
  }

  /**
   * Conditions a save adds only for some targets or later on, which the parsed condition does not
   * cover: "If the saving throw fails by 5 or more, the target also has the Unconscious
   * condition", and a second stage ("has the Petrified condition instead of the Restrained
   * condition", "must succeed on ... at the end of its next turn or become petrified", each of a
   * "Second Failure:" / "Third Failure:" stage). Each comes with the qualifier its effect is named
   * for, so the GM applies it when it happens, and whether it lasts "for the same duration" as the
   * primary condition.
   */
  static extraConditionClauses(text: string): { status: IParseStatusConditionResult; qualifier: string; sameDuration: boolean }[] {
    const results: { status: IParseStatusConditionResult; qualifier: string; sameDuration: boolean }[] = [];
    const plain = utils.nameString(text);
    const firstCondition = (clause: string, regex: RegExp): string | null => {
      for (const match of clause.matchAll(regex)) {
        const word = match.slice(1).find(Boolean);
        if (word && DDBDescriptions.getConditionInfo(word).success) return word;
      }
      return null;
    };
    for (const sentence of plain.split(/(?<=[.!?])\s+/)) {
      const failsBy = (/\bfails?\b[^.]*?\bby (\d+) or more\b/i).exec(sentence);
      if (failsBy) {
        const rest = sentence.slice(failsBy.index + failsBy[0].length);
        const word = firstCondition(rest, /\b(?:has|have) the (\w+) condition|\b(?:is|be|becomes?) (?:also |instantly |knocked )?(\w+)/gi);
        const status = word ? DDBDescriptions.conditionStatusFor(word, rest) : null;
        if (status) results.push({ status, qualifier: `fails by ${failsBy[1]} or more`, sameDuration: (/\bfor the same duration\b/i).test(rest) });
        continue;
      }
      // "Second Failure: The target has the Immobilized condition. Third Failure: The target has the
      // Paralyzed condition": each stage is its own sentence and its own effect
      const stage = (/\b(Second|Third|Fourth) Failure:([^.]*)/i).exec(sentence);
      if (stage) {
        const word = firstCondition(stage[2], /\b(?:has|gains?) the (\w+) condition/gi);
        const status = word ? DDBDescriptions.conditionStatusFor(word, stage[2]) : null;
        if (status && status.duration.value === null) {
          // the stage's time can follow its repeat save: "Second Failure: The target has the
          // Paralyzed condition, and it repeats the save ... on a success. After 1 minute, it succeeds
          // automatically."
          const stageText = new RegExp(`\\b${stage[1]} Failure:(.*?)(?=\\b(?:First|Second|Third|Fourth) Failure:|\\bSuccess:|$)`, "is")
            .exec(plain)?.[1] ?? "";
          const duration = DDBDescriptions.getDuration(stageText, false);
          if (duration.type && duration.value !== null) {
            const normalised = AutoEffects.toEffectDuration(duration.value, duration.units);
            status.duration.value = normalised.value;
            status.duration.units = normalised.units;
          }
        }
        if (status) results.push({ status, qualifier: `${stage[1].toLowerCase()} failure`, sameDuration: false });
        continue;
      }
      const later = firstCondition(sentence, /\bhas the (\w+) condition instead of the \w+ condition|\b(?:at the end of (?:its|their|the target's) next turn|repeats? the saving throw)\b[^.]*?\bor (?:be|become) (?:instantly )?(\w+)/gi);
      const status = later ? DDBDescriptions.conditionStatusFor(later, sentence) : null;
      if (status) results.push({ status, qualifier: "second failure", sameDuration: false });
    }
    return results;
  }

  // A selection of example conditions
  // DC 18 Strength saving throw or be knocked prone
  // DC 14 Constitution saving throw or become poisoned for 1 minute.
  // DC 12 Constitution saving throw or be poisoned for 1 minute
  // DC 15 Wisdom saving throw or be frightened until the end of its next turn.
  // DC 15 Charisma saving throw or be charmed
  // DC 12 Charisma saving throw or become cursed
  // DC 10 Intelligence saving throw or it can’t take a reaction until the end of its next turn
  // DC 12 Constitution saving throw or contract bluerot
  // DC 17 Strength saving throw or be thrown up to 30 feet away in a straight line
  // DC 13 Constitution saving throw or lose the ability to use reactions until the start of the weird’s
  // DC 16 Wisdom saving throw or move 1 round forward in time
  // DC 15 Constitution saving throw, or for 1 minute, its speed is reduced by 10 feet; it can take either an action or a bonus action on each of its turns, not both; and it can’t take reactions.
  // DC 15 Constitution saving throw or have disadvantage on its attack rolls until the end of its next turn
  // DC 15 Wisdom saving throw or be frightened until the end of its next turn
  // DC 13 Strength saving throw or take an extra 3 (1d6) piercing damage and be grappled (escape DC 13)
  // DC 15 Constitution saving throw or gain 1 level of exhaustion
  // DC 20 Constitution saving throw or be paralyzed for 1 minute
  // DC 17 Constitution saving throw or be cursed with loup garou lycanthropy
  // DC 12 Constitution saving throw or be cursed with mummy rot
  // DC 18 Strength saving throw or be swallowed by the neothelid. A swallowed creature is blinded and restrained, it has total cover against attacks and other effects outside the neothelid, and it takes 35 (10d6) acid damage at the start of each of the neothelid’s turns.</p><p>If the neothelid takes 30 damage or more on a single turn from a creature inside it, the neothelid must succeed on a DC 18 Constitution saving throw at the end of that turn or regurgitate all swallowed creatures, which fall prone in a space within 10 feet of the neothelid. If the neothelid dies, a swallowed creature is no longer restrained by it and can escape from the corpse by using 20 feet of movement, exiting prone.
  // (before DC) it can’t regain hit points for 1 minute
  // DC 14 Dexterity saving throw or suffer one additional effect of the shadow dancer’s choice:</p><ul>\n<li>The target is grappled (escape DC 14) if it is a Medium or smaller creature. Until the grapple ends, the target is restrained, and the shadow dancer can’t grapple another target.</li>\n<li>The target is knocked prone.</li>\n<li>The target takes 22 (4d10) necrotic damage.</li>\n</ul>\n</section>\nThe Shadow Dancer attacks with its Spiked Chain.
  // DC 15 Constitution saving throw or be stunned until the end of its next turn.
  // DC 15 Constitution saving throw or die.
  // DC 20 Strength saving throw or be pulled up to 25 feet toward the balor.
  // DC 11 Constitution saving throw or be poisoned until the end of the target’s next turn.
  // DC 14 Wisdom saving throw or be frightened of the quori for 1 minute.
  // DC 13 Constitution saving throw or be poisoned for 1 hour. If the saving throw fails by 5 or more, the target is also unconscious while poisoned in this way. The target wakes up if it takes damage or if another creature takes an action to shake it awake.


  static dcParser({ text, fallbacks = false }: { text: string; fallbacks?: boolean }): IDCParserResult {
    const results: IDCParserResult = {
      save: {
        dc: {
          formula: "",
          calculation: "",
        },
        ability: [],
      },
      match: null,
      damageAndSave: false,
      duration: {
        type: null,
        value: null,
      },
      damage: {
        type: null,
        value: null,
      },
      riderStatuses: [],
    };

    const parserText = utils.nameString(text)
      .replaceAll("[condition]", "")
      .replaceAll("[/condition]", "")
      .replaceAll("[save]", "")
      .replaceAll("[/save]", "")
      .replaceAll("[/action]", "")
      .replaceAll("[action]", "");
    const CONDITION_WORDS = DDBDescriptions.#CONDITION_WORDS;
    // "if it has the", "unless the target has the", "while it has the": a condition the text checks for
    const PREREQUISITE_GUARD = "(?<!\\b(?:if|while|unless|when|whenever) )";
    const RIDER_GUARD = `(?<!\\b(?:While (?:${CONDITION_WORDS})(?: in this way)?|Until (?:the|this) (?:curse|grapple) ends), )`;
    // anywhere in a later stage's sentence: "Second Failure: The target takes damage and has the Paralyzed condition"
    const STAGE_GUARD = "(?<!\\b(?:Second|Third|Fourth) Failure:[^.]*)";
    // "must make a DC 23 Wisdom saving throw, unless Bel is incapacitated", "unless the Lord of Ash is
    // knocked prone", "if it has the Prone condition": a state the feature needs, named by a subject of
    // up to five words; a comma ends the clause ("If it fails, it is frightened")
    const PREREQUISITE_NAMED_GUARD = "(?<!\\b(?:if|while|unless|when|whenever) (?:[\\w'’-]+ ){1,5})";
    const patterns: { name: string; regex: RegExp; damage?: boolean; strict?: boolean; reject?: (found: RegExpExecArray) => boolean }[] = [
      { name: "conditionSearch", regex: /\[\[\/save (?<ability>\w+) (?<dc>\d\d) format=long\]\](?:,)? or (?<hint>have the|be |be cursed|become|die|contract|have|it can't|suffer|gain|lose the)\s?(?:knocked )?(?:&(?:amp;)?Reference\[(?<condition>\w+)\]{\w+})?\s?(?:for (?<durationUnits>\d+) (?<durationType>minute|round|hour)| until)?(.*)??(?:.|$)/ig },
      // "against this magic" is common 2014 monster phrasing (Dreadful Glare)
      // "or fall unconscious for 10 minutes", "or fall asleep and remain unconscious for 1 minute"
      { name: "rawConditionSearch", regex: /DC (?<dc>\d+) (?<ability>\w+) (?<type>saving throw|check)(?:,| against this magic)? or (?<hint>have the|be |be cursed|become|die|contract|have|it can't|suffer|gain|lose the|fall )\s?(?:knocked |asleep and remain )?(?<condition>\w+)?\s?(?:for (?<durationUnits>\d+) (?<durationType>minute|round|hour)| until)?(.*)??(?:.|$)/ig },
      // "fails a death saving throw or dies" is the trigger, not a save the feature calls for
      { name: "rawNoDC", regex: /(?<ability>\w+)? (?<!\bdeath )(?<type>saving throw|check)(?:,| against this magic)? or (?<hint>have the|be |be cursed|become|die|contract|have|it can't|suffer|gain|lose the|fall )\s?(?:knocked |asleep and remain )?(?<condition>\w+)?\s?(?:for (\d+)\s?(?<durationType>minute|round|hour)| until)?(.*)??(?:.|$)/ig },
      { name: "rawDamageConditionSearch", regex: /DC (?<dc>\d+) (?<ability>\w+) (?<type>saving throw|check)(?:,| against this magic)? or take (?<fixed>\d+) \((?<damageValue>\d+d\d+(?:\s*[-+]\s*\d+)?)\) (?<damageType>\w+) damage and (?<hint>have the|then be|be |be cursed|become|die|contract|have|it can't|suffer|gain|lose the|fall )\s?(?:knocked )?(?<condition>\w+)?\s?(?:for (?<durationUnits>\d+) (?<durationType>minute|round|hour)| until)?(.*)?(?:.|$)/ig, damage: true },
      // lazy up to the first "Failure:", so "First Failure: ... Restrained" wins over "Second Failure: ... Petrified";
      // "Failure: The target gains the Frightened condition" (Chafkhem's Dreadful Glare) reads the same.
      // The skip never crosses a later stage's "Second/Third/Fourth Failure:", so its condition is not read
      // as the first one's when the first stage imposes none.
      { name: "rawConditionSearch2", regex: /(?<ability>\w+) (?<type>saving throw|check):\s*DC (?<dc>\d+)(?:[ .,])((?:(?!(?:Second|Third|Fourth) Failure:).)*?)Failure:\s*The target (?:has|gains) the (?<condition>\w+)(?: for (?<durationUnits>\d+) (?<durationType>minute|round|hour)| until)?/ig },
      // "and has the" covers a rider on a hit ("takes an extra 3 (1d6) Piercing damage and has the Prone condition"),
      // "but has the" a condition beside a reprieve ("becomes Stable but has the Poisoned condition").
      // A prerequisite clause ("It can't use this trait if it has the Incapacitated condition") names a
      // condition the feature requires, never one it imposes.
      // A pair ("and has the Deafened and Stunned conditions") reads its first; the second is a rider.
      // "While cursed, the target has the Blinded condition" and "Until the curse ends, ..." ride on
      // the condition they name, so a condition there is never the primary one; "While trapped, the
      // target has ..." still is.
      // A later stage's condition ("Second Failure: The target has the Petrified condition") is never the primary one.
      { name: "monsterAndCondition", regex: new RegExp(`${PREREQUISITE_GUARD}${RIDER_GUARD}${STAGE_GUARD}(the target has the|subject that creature to the|it has the|and has the|but has the) (?<condition>\\w+)(?: and \\w+)? conditions?`, "ig") },
      { name: "onHitSearch", regex: /On a hit, the target is (?<condition>\w+)? until/ig },
      { name: "saveSearch", regex: /On a failed save, a creature takes (\d+)?d(\d+) (\w+) damage and is (?<condition>\w+)(?: for (?<durationUnits>\d+) (?<durationType>minute|round|hour))?/ig },
      { name: "saveSearch", regex: /On a failed save, (?:a|the) creature takes (\d+)?d(\d+) (\w+) damage and has the (?<condition>\w+) condition until the (?<specialDuration>\w+) of your next turn/ig },
      { name: "successSearch", regex: /succeed on a (?<ability>\w+) (?<type>saving throw|check) \(DC 8 plus your (?<modifier>\w+) modifier and Proficiency Bonus\) or (?:have the) (?<condition>\w+) condition until /ig },
      { name: "successSearch", regex: /succeed on a (?<ability>\w+) (?<type>saving throw|check)(?: \(DC equal to 8 \+ your proficiency bonus \+ your (?<modifier>\w+) modifier\))? or (?:be|become) (?<condition>\w+) (of you )?until /ig },
      { name: "snippetSearch", regex: /succeed on a (?<ability>\w+) (?<type>saving throw|check) \(DC {{savedc:(?<modifier>\w+)}}\)? or be (?<condition>\w+) until/ig },
      { name: "spellcasterSearch", regex: /a (?<ability>\w+) (?<type>saving throw|check) against your (?<spellcasting>spell save DC|spellcasting|spell casting)/ig },
      { name: "paladinMatch", regex: /a (?<ability>\w+) (?<type>saving throw|check). On a failed save, a creature becomes (?<condition>\w+)(?: of|.| )/ig },
      { name: "paladinMatch2", regex: /a (?<ability>\w+) (?<type>saving throw|check). On a failed save, the attacker/ig },
      // 2014-era monster phrasings. Kept late in the chain so they cannot steal ability/DC captures from
      // the more specific patterns above.
      // "If the saving throw fails by 5 or more, the creature is instantly petrified." (2014 Medusa)
      { name: "failsByMatch", regex: /sav(?:e|ing throw) fails(?: by \d+ or more)?, (?:the|a|each) (?:creature|target) (?:is|becomes) (?:instantly |also |magically )?(?<condition>\w+)/ig },
      // "On a failed save, the creature magically begins to turn to stone and is restrained." (2014 Basilisk)
      // "On a failure, a creature takes 31 (9d6) thunder damage and is deafened for 1 hour." is read
      // for monsters only, as is the "plus the X conditions" failure below: in a character feature with
      // many activities one option's condition would link to all of them (Set Trap's 25 traps took Poisoned)
      {
        name: "failedSaveIsMatch",
        regex: fallbacks
          ? /On a (?:failed save|failure), (?:the|a|each) (?:creature|target)\b[^.]*? (?:is|becomes) (?:instantly |also |magically )?(?<condition>\w+)(?: for (?<durationUnits>\d+) (?<durationType>minute|round|hour)| until)?/ig
          : /On a failed save, (?:the|a|each) (?:creature|target)\b[^.]*? (?:is|becomes) (?:instantly |also |magically )?(?<condition>\w+)(?: for (?<durationUnits>\d+) (?<durationType>minute|round|hour)| until)?/ig,
      },
      // "a creature that fails the save begins to turn to stone and is restrained"
      { name: "failsTheSaveMatch", regex: /fails the sav(?:e|ing throw)\b[^.]*? (?:is|becomes) (?:instantly |also |magically )?(?<condition>\w+)/ig },
      ...(fallbacks
        ? [
          // "Failure: 56 (8d10 + 12) Piercing damage plus the Grappled and Restrained conditions"
          { name: "failurePlusMatch", regex: /(?<ability>\w+) (?<type>saving throw|check)(?:\s*\([^)]*\))?:\s*DC (?<dc>\d+)\b[\s\S]*?(?<!\b(?:Second|Third|Fourth) )Failure:[^.]*?\bplus the (?<condition>\w+)(?: and \w+)? conditions?/ig },
        ]
        : []),
      // a hit that grapples with no save: "the target is grappled (escape DC 14)" (2014 monsters, the
      // Apparatus of Kwalish's claws); the escape check that ends it never carries the condition, so
      // it lands on the attack
      { name: "grappledOnHitMatch", regex: /\b(?:the target|it|the creature|that creature|they) (?:is|are|has the) (?<condition>grappled)(?: condition)? \(escape DC \d+\)/ig },
    ];
    // The strict fallbacks below and the search past a non-condition read monster stat blocks, where
    // each feature's text is its own. A choice feature's options are built from the parent's whole
    // text, so for them a later sentence is another option's (Raging Storm's Tundra took the Sea's
    // Prone), and they keep the first-match reading.
    if (fallbacks) {
      // what a hit's condition clause may say of its target: "if the target is a Large or smaller
      // creature", "if it is a living creature", "if it is Large or smaller"
      const sizes = DICTIONARY.sizes.map((size) => size.name).join("|");
      const targetIs = new RegExp(`^\\s*(?:the target|it|that creature)(?: is|'s) (?:(?:an? )?(?:[\\w-]+(?: or (?:smaller|larger))? )?creature|(?:${sizes})(?: or (?:smaller|larger))?)\\s*$`, "i");
      // the failure-clause fallbacks start at a first "Failure:", never a "Second Failure:" stage
      patterns.push(
        // the condition after the damage in a failure clause: "On a failed save, the creature takes
        // 71 (11d12) force damage and is knocked prone", "is pushed up to 15 feet away and knocked prone",
        // "Unless the save succeeds, the creature is frightened until the start of its next turn"
        { name: "failureClauseIs", regex: new RegExp(`(?:On a (?:failed save|failure)|Unless the (?:save|saving throw) succeeds|(?<!\\b(?:Second|Third|Fourth) )(?:First )?Failure:)[^.]*?\\b(?:(?:is|are|be|becomes?) (?:instantly |also |magically |knocked )?|knocked )(?:\\w+;)?(?<condition>${CONDITION_WORDS})\\b(?: for (?<durationUnits>\\d+) (?<durationType>minute|round|hour))?`, "ig"), strict: true },
        // "On a failed save, the target takes 13 (3d8) poison damage and has the blinded and deafened conditions"
        { name: "failureClauseHas", regex: new RegExp(`(?:On a (?:failed save|failure)|(?<!\\b(?:Second|Third|Fourth) )(?:First )?Failure:)[^.]*?\\b(?:has|have) the (?<condition>${CONDITION_WORDS})(?: and \\w+)? conditions?`, "ig"), strict: true },
        // the last resort: a condition the save's own sentence imposes ("saving throw, or it takes 16
        // (3d10) psychic damage and is frightened", "Creatures who fail this saving throw are pushed 10
        // feet and knocked prone", "must succeed on ... saving throw or have the stunned condition",
        // "A creature that fails its save takes 4 (1d8) acid damage and is knocked prone", "saving throw,
        // taking 22 (3d10 + 6) bludgeoning damage and falling prone on a failed save"). A 2024
        // "Saving Throw: DC 15, one creature that is Grappled by ..." or "... that has the Prone
        // condition" names the targets it may choose, so that sentence imposes nothing.
        { name: "saveSentence", regex: new RegExp(`(?:saving throw(?!(?:\\s*\\([^)]*\\))?:\\s*DC)|fails? (?:the|its|this) save)\\b[^.]*?\\b(?:${PREREQUISITE_NAMED_GUARD}(?:is|are|be|becomes?) (?:instantly |also |magically |knocked )?|${PREREQUISITE_NAMED_GUARD}(?:knocked|falling) |${PREREQUISITE_NAMED_GUARD}(?:has|have) the )(?:\\w+;)?(?<condition>${CONDITION_WORDS})\\b(?: condition)?(?: for (?<durationUnits>\\d+) (?<durationType>minute|round|hour))?`, "ig"), strict: true },
        // one Exhaustion level from the save: "saving throw or gain 1 level of exhaustion", "Failure:
        // 14 (4d6) Psychic damage, and the target gains 1 Exhaustion level", "suffers 1 level of exhaustion"
        { name: "exhaustionLevel", regex: /(?:saving throw|fails? (?:the|its|this) save|On a (?:failed save|failure)|(?<!\b(?:Second|Third|Fourth) )(?:First )?Failure:)[^.]*?\b(?:gains?|suffers?) (?:1|one|an?) (?:level of )?(?<condition>exhaustion)\b/ig, strict: true },
        // a condition a hit imposes with no save, in the hit's own sentence: "Hit: 7 (2d4 + 2) piercing
        // damage, and if the target is a creature, it is paralyzed until the start of the priest's next
        // turn"; a clause before it may only say what the target is ("a creature", "a Large or smaller
        // creature"): "if the target is already prone, it is paralyzed" needs a state it may not have
        {
          name: "hitIsMatch",
          regex: new RegExp(`\\bHit:[^.]*?\\b${PREREQUISITE_GUARD}(?:the target|it|the creature|that creature) (?:is|becomes) (?:also )?(?:pushed (?:up to )?\\d+ feet[^.,;]*? and )?(?:knocked )?(?<condition>${CONDITION_WORDS})\\b(?: for (?<durationUnits>\\d+) (?<durationType>minute|round|hour))?`, "ig"),
          strict: true,
          // the clauses before the condition and after it, to the sentence's end ("it is paralyzed if
          // it is already prone"); each may only name the creature, with nothing after "creature"
          reject: (found) => {
            const end = (found.index ?? 0) + found[0].length;
            const stop = found.input.indexOf(".", end);
            const after = found.input.slice(end, stop < 0 ? undefined : stop);
            // a coordinated clause after it is its own ("..., and whenever it stands up, it takes ...")
            const coordinated = (/,\s*(?:and|but|then)\s+|;/i).exec(after);
            const clauses = `${found[0]}${coordinated ? after.slice(0, coordinated.index) : after}`;
            // "or 14 (2d10 + 3) slashing damage if used with two hands" is the weapon's grip, not the target's state
            return [...clauses.matchAll(/\b(?:if|unless|while|when|whenever)\b(?! (?:used|wielded) with\b)([^,.]*)/gi)]
              .some((clause) => !targetIs.test(clause[1]));
          },
        },
      );
    }

    // The first structural match supplies the save, as feature saves read it. Its condition word
    // can still be no condition at all ("or be pushed 5 feet away and knocked prone"), so the search
    // carries on, through later matches and later patterns, for one that names a real condition.
    // It stays within that match's sentence and the next ("... saving throw. On a failed save, ..."):
    // further on is another option's text (Raging Storm's Tundra once took the Sea's Prone).
    const realCondition = (found: RegExpExecArray) => !!found.groups?.condition
      && DDBDescriptions.getConditionInfo(found.groups.condition, found.groups.hint).success;
    // "If the saving throw fails by 5 or more, the creature is also stunned" is for some targets
    // only (extraConditionClauses gives it its own effect), and so is one row of a roll table ("Roll
    // 1d6: on a 1-2, ...; on a 5-6, the target gains 1 Exhaustion level", "the creature rolls a d8 to
    // determine what it does during the current turn: 1-4: The creature is stunned"), so the strict
    // fallbacks pass both by. A plain roll ("rolls a d6, takes that much psychic damage, and is
    // frightened") is not a table.
    const conditional = (found: RegExpExecArray) => (/\bby \d+ or more\b|\bon an? \d+(?:-\d+)?,|\brolls? an? d\d+\b[^.]*?\b\d+(?:\s*[-–'’]\s*\d+)?:/i).test(found[0]);
    let first: { match: RegExpExecArray; damage: boolean } | null = null;
    let chosen: { match: RegExpExecArray; damage: boolean } | null = null;
    let window: { start: number; end: number } | null = null;
    const inWindow = (found: RegExpExecArray) => !window || (found.index >= window.start && found.index < window.end);
    for (const pattern of patterns) {
      pattern.regex.lastIndex = 0;
      for (const found of parserText.matchAll(pattern.regex)) {
        if (pattern.strict && conditional(found)) continue;
        if (pattern.reject?.(found)) continue;
        if (!first) {
          first = { match: found, damage: pattern.damage === true };
          const sentenceEnd = parserText.indexOf(".", found.index + found[0].length);
          const nextEnd = sentenceEnd < 0 ? -1 : parserText.indexOf(".", sentenceEnd + 1);
          window = {
            start: parserText.lastIndexOf(".", found.index) + 1,
            end: nextEnd < 0 ? parserText.length : nextEnd + 1,
          };
        }
        if (realCondition(found) && inWindow(found) && (fallbacks || found === first.match)) {
          chosen = { match: found, damage: pattern.damage === true };
          break;
        }
      }
      if (chosen || (first && !fallbacks)) break;
    }
    const match: RegExpExecArray | null = chosen?.match ?? first?.match ?? null;
    const used = chosen ?? first;
    if (used?.damage && used.match.groups) {
      results.damageAndSave = true;
      results.damage = {
        type: used.match.groups.damageType.trim(),
        value: used.match.groups.damageValue.trim(),
      };
    }

    const matchGroups = match?.groups;
    // the first match's save, unless it named no ability and the chosen one does
    const saveGroups = first?.match.groups?.ability || !matchGroups?.ability ? first?.match.groups : matchGroups;
    if (match && matchGroups && saveGroups) {
      if ((saveGroups.type ?? matchGroups.type) === "check") results.check = true;
      results.save = {
        dc: {
          formula: saveGroups["dc"] ?? "",
          calculation: saveGroups["spellcasting"] ? "spellcasting" : (saveGroups["modifier"]?.toLowerCase().substring(0, 3) ?? ""),
        },
        ability: saveGroups["ability"] ? [saveGroups["ability"].toLowerCase().substring(0, 3)] : [],
      };
      if (results.save.dc.calculation === "" && results.save.dc.formula === "") {
        if (parserText.toLowerCase().includes("channel divinity)")) {
          results.save.dc.calculation = "spellcasting";
        }
      }
    }

    const conditionGroup = matchGroups?.["condition"];
    if (conditionGroup) {
      results.riderStatuses = DDBDescriptions.getRiderStatusEffects({
        text,
        condition: conditionGroup,
      });
    }

    results.match = match;

    const durationUnits = matchGroups?.durationUnits;
    if (durationUnits) {
      results.duration.units = durationUnits.trim();
    }
    const durationType = matchGroups?.durationType;
    if (durationType) {
      results.duration.type = durationType.trim();
    }

    return results;
  }

  // Non-condition words that describe a rules state carrying a real condition.
  // "or be possessed by the ghost; ... the target is incapacitated and loses
  // control of its body" (2014 Ghost): the first matching phrase captures
  // "possessed", which is mechanically the Incapacitated condition.
  static CONDITION_ALIASES: Record<string, string> = {
    possessed: "incapacitated",
    suffocating: "suffocation",
    // dnd5e's Cursed status, which DDB has no condition for ("Failure: The target is cursed")
    cursed: "cursed",
  };

  static getConditionInfo(condition: string, hint?: string): {
    success: boolean;
    condition: string | null;
    group4: boolean | null;
    group4Condition: IDDBDamageAdjustment | null;
    conditionName: string;
  } {
    const result: {
      success: boolean;
      condition: string | null;
      group4: boolean | null;
      group4Condition: IDDBDamageAdjustment | null;
      conditionName: string;
    } = {
      success: true,
      condition: null,
      group4: null,
      group4Condition: null,
      conditionName: utils.capitalize(condition),
    };
    result.condition = condition.toLowerCase();
    // group 4 condition - .e.g. "DC 18 Strength saving throw or be knocked prone"
    const group4Condition = condition
      ? DICTIONARY.actor.damageAdjustments
        .filter((type) => type.type === 4)
        .find(
          (type) => type.name.toLowerCase() === condition.toLowerCase()
            || type.foundryValue === condition.toLowerCase(),
        )
      : undefined;
    const aliasedCondition = DDBDescriptions.CONDITION_ALIASES[condition.toLowerCase()];
    if (group4Condition) {
      result.condition = group4Condition.foundryValue ?? null;
      result.group4 = true;
      result.group4Condition = group4Condition;
      result.conditionName = group4Condition.name;
    } else if (aliasedCondition) {
      const aliasGroup4 = DICTIONARY.actor.damageAdjustments
        .filter((type) => type.type === 4)
        .find((type) => type.foundryValue === aliasedCondition);
      result.condition = aliasedCondition;
      result.group4 = true;
      result.group4Condition = aliasGroup4 ?? null;
      result.conditionName = aliasGroup4?.name ?? utils.capitalize(aliasedCondition);
    } else if (hint === "die") {
      result.condition = "dead";
      result.conditionName = "Dead";
    } else {
      result.success = false;
      logger.debug(`Odd condition ${condition} found`);
    }
    return result;
  }

  static parseStatusCondition({ text, fallbacks = false }: { text: string; fallbacks?: boolean }): IParseStatusConditionResult {
    const result: IParseStatusConditionResult = {
      success: false,
      check: false,
      save: {
        dc: {
          formula: "",
          calculation: "",
        },
        ability: null,
      },
      condition: null,
      group4: null,
      group4Condition: null,
      conditionName: null,
      duration: {
        value: null,
        units: null,
      },
      specialDurations: [],
      expiry: null,
      match: null,
      riderStatuses: [],
    };

    const parserText = utils.nameString(text);
    const matchResults = DDBDescriptions.dcParser({ text: parserText, fallbacks });

    // console.warn("condition status", match);
    if (matchResults.match) {
      const match = matchResults.match;
      result.match = match;
      if (match.groups?.type === "check") result.check = true;
      result.save = matchResults.save;

      const condition = match.groups?.["condition"];
      result.condition = condition ?? null;

      if (!condition) {
        logger.debug(`Not condition found`, {
          text,
        });
        return result;
      }

      const parsedCondition = DDBDescriptions.getConditionInfo(condition, match.groups?.hint);
      // console.warn({parsedCondition, matchResults});
      if (parsedCondition.success) {
        result.condition = parsedCondition.condition;
        result.conditionName = parsedCondition.conditionName;
        result.group4 = parsedCondition.group4;
        // group 4 condition - .e.g. "DC 18 Strength saving throw or be knocked prone"
        result.group4Condition = parsedCondition.group4Condition;
      } else {
        logger.debug(`Odd condition ${result.condition} found`, {
          text,
        });
        return result;
      }

      result.success = true;
      // "Success: The target is immune to this werewolf's curse for 24 hours" times the immunity, not
      // the condition
      // the clause alone goes: "paralyzed for 1 minute, unless it is immune to cold damage" keeps its minute.
      // A later stage's time ("Second Failure: The target has the Paralyzed condition for 1 hour") is that
      // stage's, never the primary condition's, and so is the cap that follows its repeat save ("...
      // ending the effect on itself on a success. After 1 minute, it succeeds automatically.")
      const duration = DDBDescriptions.getDuration(parserText
        .replace(/\bimmune to\b[^.]*?\bfor \d+ \w+/gi, "")
        .replace(/\b(?:Second|Third|Fourth) Failure:[^.]*\.?(?:\s*After \d+ \w+, [\w ]+? succeeds? automatically\.?)?/gi, ""));

      if (duration.type && duration.value !== null) {
        const normalised = AutoEffects.toEffectDuration(duration.value, duration.units);
        result.duration.value = normalised.value;
        result.duration.units = normalised.units;
      }
      result.specialDurations = duration.dae ?? [];
      result.expiry = duration.expiry;
    }

    result.riderStatuses = matchResults.riderStatuses;

    return result;
  }


  static featureBasics({ text }: { text: string }): IFeatureBasicsResult {

    const standardMatchRegex = /(?<range>Melee|Ranged|Melee\s+or\s+Ranged)\s+(?<type>|Weapon|Spell)\s*(?<attackRoll>Attack|Attack Roll):\s*(?<bonus>[+-]\d+|your (?:\w+\s*)*)\s*(?<pb>plus PB\s|\+ PB\s)?(?:to\s+hit|,|\(|\.)/i;
    const standardAttackMatches = standardMatchRegex.exec(text);
    // a companion's to-hit is the summoner's: their spell attack modifier, "your attack modifier
    // using Strength" (Primal Spirit) or "your Constitution modifier plus your PB" (Dog & Hound)
    const summonAttackRegex = /(?<range>Melee|Ranged|Melee\s+or\s+Ranged)\s+(?<type>|Weapon|Spell)\s*(?<attackRoll>Attack|Attack Roll):\s*(?<spellAttackMod>Bonus equals your (?:spell attack modifier|attack modifier using \w+|\w+ modifier plus your (?:PB|Proficiency Bonus)))/i;
    const summonAttackMatches = summonAttackRegex.exec(text);

    const match = standardAttackMatches ?? summonAttackMatches;
    // named groups are always present when these regexes match
    const matchGroups = match?.groups;
    const standardGroups = standardAttackMatches?.groups;
    const summonGroups = summonAttackMatches?.groups;
    const weaponAttack = matchGroups
      ? (matchGroups.type.toLowerCase() === "weapon" || matchGroups.type === "")
      : false;

    const spellAttack = matchGroups ? matchGroups.type.toLowerCase() === "spell" : false;
    const meleeAttack = matchGroups ? matchGroups.range.includes("Melee") : false;
    const rangedAttack = matchGroups ? matchGroups.range.includes("Ranged") : false;

    const pbToAttack = standardGroups ? standardGroups.pb !== undefined : false;
    const yourSpellAttackModToHit = standardGroups?.bonus?.startsWith("your spell")
      ?? Boolean(summonGroups?.spellAttackMod);

    const toHit = standardGroups
      ? Number.isInteger(parseInt(standardGroups.bonus))
        ? parseInt(standardGroups.bonus)
        : 0
      : 0;

    const isSummonAttack = summonGroups
      ? summonGroups.range !== undefined
      : false;

    const isAttack = isSummonAttack
      ? true
      : standardGroups
        ? standardGroups.range !== undefined
        : false;

    const save: IFeatureBasicsSave = {
      ability: [],
      dc: {
        calculation: "",
        formula: "",
      },
      half: false,
    };

    const spellSaveSearch = /(?<ability>\w+) saving throw against your spell save DC/i;
    const spellSave = text.match(spellSaveSearch);
    // a companion's save DC is the summoner's: "Strength Saving Throw: DC equals your spell save DC",
    // or "a Strength saving throw (DC equals 8 plus your Constitution modifier and PB)" (Dog & Hound)
    const summonSaveSearch = /(?<ability>\w+) Saving Throw(?::|\s*\()\s*DC equals (?:your spell save DC|8 plus your \w+ modifier and (?:your )?(?:PB|Proficiency Bonus))/i;
    const summonSave = text.match(summonSaveSearch);

    // a check the target makes to free itself ("As an action, the restrained target can make a DC 12
    // Strength check, bursting the webbing on a success") is the escape, not a save the feature calls for
    // so is the roll a swallowing monster makes to keep its meal down ("the worm must succeed on a DC 21
    // Constitution saving throw at the end of that turn or regurgitate all swallowed creatures")
    // "DC 16 Strength or Dexterity saving throw (target's choice)" offers both abilities; a
    // two-ability check is left to parseChecks, as it is usually the escape
    const saveSearch = new RegExp(`DC (?<dc>\\d+) (?<ability>\\w+)(?: or (?<secondAbility>${DDBDescriptions.SAVE_ABILITY_NAMES})(?= saving throw))? (?<type>saving throw|check)`, "gi");
    const saveSearchMatch = [...text.matchAll(saveSearch)]
      .find((match) => !DDBDescriptions.isSwallowerRollAt(text, match.index ?? 0)
        && (match.groups?.type.toLowerCase() !== "check" || !DDBDescriptions.isReleaseCheckAt(text, match.index ?? 0))) ?? null;
    // Paizo's stat blocks leave a space inside each italic label ("<em> Constitution Saving Throw: </em>"),
    // so the stripped text can have more than one space after the colon
    // "Strength or Dexterity Saving Throw (target's choice): DC 16" offers both abilities
    const saveSearchNew = new RegExp(`(?:(?<orAbility>${DDBDescriptions.SAVE_ABILITY_NAMES}) or )?(?<ability>\\w+) (?<type>saving throw|check)(?:\\s*\\([^)]*\\))?:\\s*DC (?<dc>\\d+)`, "i");
    const saveSearchNewMatch = text.match(saveSearchNew);

    // earliest wins, NOT 2014-first: see firstMatch
    const savingThrow = DDBDescriptions.firstMatch(saveSearchMatch, saveSearchNewMatch);
    const halfMatch = DDBDescriptions.halfOnSave(text) || DDBDescriptions.#halfOnSuccessFor(text, savingThrow);
    if (halfMatch) save.half = true;

    if (savingThrow?.groups) {
      save.dc.formula = savingThrow.groups.dc;
      save.dc.calculation = "";
      const { orAbility, ability, secondAbility } = savingThrow.groups;
      save.ability = orAbility || secondAbility
        ? DDBDescriptions.saveAbilityKeys(orAbility ?? ability, orAbility ? ability : secondAbility)
        : [ability.toLowerCase().substring(0, 3)];
    } else if (spellSave?.groups) {
      // save.dc = 10;
      save.ability = [spellSave.groups.ability.toLowerCase().substring(0, 3)];
      save.dc.calculation = "spellcasting";
    } else if (summonSave?.groups) {
      save.ability = [summonSave.groups.ability.toLowerCase().substring(0, 3)];
      save.dc.calculation = "spellcasting";
    }

    const healingRegex = /(regains|regain)\s+?(?:([0-9]+))?(?: *\(?([0-9]*d[0-9]+(?:\s*[-+]\s*[0-9]+)??)\)?)?\s+hit\s+points/i;
    const healingMatch = healingRegex.test(text);

    const result: IFeatureBasicsResult = {
      matches: {
        attackMatches: standardAttackMatches,
        summonAttackMatches,
        healingMatch,
        spellSave,
        saveSearchMatch,
        saveSearchNewMatch,
        halfMatch,
      },
      save,
      midiProperties: isAttack
        ? { otherSaveDamage: "halfdam" }
        : { saveDamage: "halfdam" },
      properties: {
        isAttack,
        isSummonAttack,
        spellSaveRegExpMatchArray: spellSave,
        isSpellSave: Boolean(spellSave),
        savingThrowRegExpMatchArray: savingThrow,
        isSavingThrow: Boolean(savingThrow),
        summonSaveRegExpMatchArray: summonSave,
        isSummonSave: Boolean(summonSave),
        isSave: Boolean(spellSave || savingThrow || summonSave),
        halfDamage: halfMatch,
        pbToAttack,
        weaponAttack,
        spellAttack,
        meleeAttack,
        rangedAttack,
        healingAction: healingMatch,
        toHit,
        yourSpellAttackModToHit,
      },
    };

    return result;
  }

  static splitStringByComma(str: string): string[] {
    // Regular expression to match commas not inside brackets
    const regex = /,(?![^(]*\))/g;
    const result = str.split(regex);
    return result.map((item) => item.replaceAll("*", "").trim().replace(/\.$/, ""));
  }

  /**
   * The spell components a monster's spellcasting text waives, as dnd5e spell properties.
   * "requiring no Material components" waives Material only and "no Somatic or Material
   * components" the two named, while "no spell components" or a bare "no components" (including
   * "no components other than its gear") waives Verbal, Somatic and Material.
   */
  static monsterIgnoredComponents(text: string): TSpellProperties[] {
    const ignored = new Set<TSpellProperties>();
    const regex = /\bno ((?:(?:verbal|somatic|material|spell|spellcasting)\b,?\s+(?:(?:or|and)\s+)?)*)components?\b/gi;
    for (const match of text.matchAll(regex)) {
      const named = match[1].toLowerCase().match(/verbal|somatic|material/g) ?? [];
      const components = named.length > 0 ? named : ["verbal", "somatic", "material"];
      for (const component of components) {
        ignored.add(component === "verbal" ? "vocal" : component as TSpellProperties);
      }
    }
    return [...ignored];
  }

  /**
   * Parse a single spell entry from monster text, e.g. "charm person (level 5 version)" or
   * "invisibility (self only, 1-hour duration)", splitting the parenthetical qualifiers into
   * level / self-target / duration data and keeping any unrecognised qualifier as the `extra` label.
   */
  static parseMonsterSpellEntry(spellName: string): IDDBParsedMonsterSpell {
    const extraCheckRegex = /(.*)\((.*)\)/i;
    const extraMatch = extraCheckRegex.exec(spellName.trim());

    let level = null;
    let targetSelf = null;
    let duration = null;
    let dc: number | undefined;
    const extras = [];

    if (extraMatch) {
      for (const extra of extraMatch[2].split(",")) {
        const levelRegex = /level (\d) version/i;
        const levelMatch = levelRegex.exec(extra);
        if (levelMatch) level = levelMatch[1];
        const targetSelfRegex = /(self only|on itself)/i;
        const targetSelfMatch = targetSelfRegex.exec(extra);
        if (targetSelfMatch) targetSelf = true;
        const durationRegex = /(\d+)-(\w+) duration/i;
        const durationMatch = durationRegex.exec(extra);
        if (durationMatch) {
          duration = {
            override: true,
            value: durationMatch[1],
            units: durationMatch[2],
          };
        }
        // "(DC 17, level 4 version)", "(DC 15 Dexterity)": the DC is the cast's save, not part of its name
        const dcMatch = (/^\s*DC (\d+)(?: (?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma))?\s*$/i).exec(extra);
        if (dcMatch) dc = Number(dcMatch[1]);
        if (!levelMatch && !dcMatch) {
          extras.push(extra.trim());
        }
      }
    }
    return {
      name: extraMatch ? extraMatch[1].trim() : spellName.trim(),
      level,
      extra: extras.length > 0 ? extras.join(", ") : null,
      targetSelf,
      duration,
      ...(dc !== undefined ? { dc } : {}),
    };
  }

  static parseOutMonsterSpells(text: string): IDDBParsedMonsterSpell[] {
    const results: IDDBParsedMonsterSpell[] = [];
    const processSpell = DDBDescriptions.parseMonsterSpellEntry;

    // 3/day each: charm person (level 5 version), color spray, detect thoughts, hold person (level 3 version)
    const innateSearch = /^(\d+)\/(\w+)(?:\s+each)?:\s+(.*$)/i;
    const innateMatch = text.match(innateSearch);

    // console.warn(innateMatch);
    if (innateMatch) {
      DDBDescriptions.splitStringByComma(innateMatch[3]).forEach((spell: string) => {
        const data = processSpell(spell);
        results.push(foundry.utils.mergeObject(data, {
          period: innateMatch[2],
          quantity: innateMatch[1],
        }));
      });
    }

    // At will: dancing lights
    const atWillSearch = /^at will:\s+(.*$)/i;
    const atWillMatch = text.match(atWillSearch);
    // console.warn(atWillMatch);
    if (atWillMatch) {
      DDBDescriptions.splitStringByComma(atWillMatch[1]).forEach((spell: string) => {
        results.push(processSpell(spell));
      });
    }

    return results;
  };

  /**
   * Wordings where "magic" names something other than the feature's own effect: spells and magic
   * items, resistances and immunities, healing or restoration by other means, and what ends,
   * suppresses or sees through someone else's magic.
   */
  static #NOT_OWN_MAGIC_REGEX = new RegExp([
    /\b(?:detect|dispel) magic\b/,
    /\bmagic (?:missile|weapon|circle|mouth|jar|aura)s?\b/,
    /\bantimagic\b/,
    /\bmagic(?:al)? (?:items?|objects?|weapons?|armor|control gem|potions?|prosthetic\w*|properties)\b/,
    /\b(?:limited )?magic (?:resistance|immunity)\b/,
    /\b(?:a|the) magic action\b/,
    /\bnon-?magic(?:al)?\b/,
    /\b(?:or|and|,) (?:other|similar|comparable|any) magic(?:al)?(?: effects?)?\b/,
    /\b(?:spells?|curse|restoration|heal|wish)\b,? (?:or|and) (?:other |similar )?magic(?:al)?(?: effects?)?\b/,
    /\b(?:another|other) magical effects?\b/,
    /\bmagic (?:and|or) other\b/,
    /\bmagical (?:means|healing)\b/,
    /\bmagically returns?\b/,
    /\bmagic that\b/,
    /\bmighty magic\b/,
    /\b(?:targeted|removed|ended|cured) by magic\b/,
    /\bfrom magic or\b/,
    /\bmagic can[’']t\b/,
    /\bregeneration, magic\b/,
    /\bbears? magic\b/,
    /\bambient magic\b/,
    /\bend(?:s)? (?:one|a|any|all) magical effects?\b/,
    /\b(?:\w+ )?attacks are magical\b/,
    /\bspells (?:or|and) magical effects\b/,
    /\bagainst (?:spells and )?(?:other )?magical effects\b/,
    /\bsee through magical darkness\b/,
    /\bexcept magical\b/,
    /\bitem[’']s magic\b/,
    /\bschool of magic\b/,
    /\b(?:ongoing|source of) magical\b/,
    /\bnight and magic\b/,
  ].map((regex) => regex.source).join("|"), "gi");

  /**
   * True when a monster feature's text describes its own effect as magic ("magically emits psychic
   * energy", "a magical eye ray", "a saving throw against this magic"), once the wordings that name
   * other magic are set aside. Spells cast by the feature are covered by their own activities.
   */
  static describesOwnMagic(text: string): boolean {
    return (/\bmagic(?:al|ally)?\b/i).test(text.replace(DDBDescriptions.#NOT_OWN_MAGIC_REGEX, " "));
  }

  /**
   * True when a feature says its own attack or damage is magical ("This attack is magical", "The
   * javelin is considered a magic weapon"), which is what lets it overcome resistance to
   * nonmagical damage.
   */
  static declaresOwnAttackMagical(text: string): boolean {
    return (/\b(?:this (?:attack|damage) is (?:considered )?magical|is considered (?:a )?magic(?:al)? weapon)\b/i).test(text);
  }

  /**
   * Reads the attacks a creature trait makes magical ("The golem's weapon attacks are magical",
   * "Its Slam attacks are magical", "unarmed strikes are magical", "Imix's slam attacks are treated
   * as magical"), or with `material` "adamantine", adamantine ("Ogrémoch's slam attacks are treated
   * as magical and adamantine"). Returns the lower-case word(s) naming the attacks: "weapon",
   * "unarmed", an attack's name, or "" for all of its attacks. Conditional sentences ("While ...",
   * "If ..."), a timed grant ("until the start of its next turn", "for 1 minute") and another
   * creature's attacks ("the target's attacks are treated as magical") are left out. A named weapon
   * ("its club is magical") gives that weapon's name.
   */
  static magicalAttackScopes(text: string, material: "magical" | "adamantine" = "magical"): string[] {
    const scopes = new Set<string>();
    const quality = material === "adamantine" ? "(?:magical and )?adamantine" : "magical";
    for (const sentence of text.split(/(?<=[.!?])\s+/)) {
      if ((/^\s*(?:while|if|when|as long as)\b/i).test(sentence)) continue;
      if ((/\buntil\b|\bfor (?:\d+|one|a|an) (?:rounds?|minutes?|hours?)\b/i).test(sentence)) continue;
      // "weapon attacks are imbued with blue fey fire and magical" (Tome of Beasts monoliths)
      const regex = new RegExp(`(?:[’'](?:s\\b)?|\\b(?:its|his|her|their)\\b)\\s+((?:[\\w-]+ ){0,3}?)(?:attacks|strikes) are (?:considered |treated as |imbued with [\\w ]+? and )?${quality}\\b`, "gi");
      for (const match of sentence.matchAll(regex)) {
        const owner = sentence.slice(0, match.index).trim().split(/\s+/).pop() ?? "";
        if ((/^(?:targets?|creatures?|ally|allies|enem(?:y|ies)|foes?)$/i).test(owner)) continue;
        scopes.add(match[1].trim().toLowerCase());
      }
      // a named weapon rather than its attacks ("its club is magical", "attacks with its Antler
      // Glaive are magical"); the clause has to end there, so "its area is magical darkness" is left
      const weapon = new RegExp(`\\b(?:its|his|her|their)\\s+((?:[\\w-]+ ){0,2}?[\\w-]+) (?:is|are) (?:considered |treated as )?${quality}(?=[.,;]| and\\b| for\\b|$)`, "gi");
      for (const match of sentence.matchAll(weapon)) {
        const name = match[1].trim().toLowerCase();
        if ((/\b(?:attacks|strikes)$/).test(name)) continue;
        scopes.add(name);
      }
    }
    return Array.from(scopes);
  }

}
