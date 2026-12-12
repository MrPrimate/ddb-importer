/**
 * Readers for monster text that calls other creatures onto the map. Shared by the generic summon
 * enricher and the lair reader, and free of imports so both can use it from anywhere.
 *
 * D&D Beyond leaves the residue of its monster tag on most creature names, as
 * "singular;plural" ("1d4 giant rat;giant rats"). Where it is present the name is certain; where
 * it is not ("summons an earth elemental") the name is whatever follows the count, which is only
 * trusted because the features that reach this are picked by name.
 *
 * That residue is what a bulk munch receives. A monster fetched by id arrives with the tag intact
 * instead, as a link carrying the creature's D&D Beyond id; `monsterLinksToResidue` rewrites those
 * links into the residue form so one reader serves both, and hands back the ids.
 */

// the lookbehind keeps the match off the link's own data-tooltip-href, which ends in "-tooltip"
const MONSTER_LINK = /<a\s[^>]*?(?<![-\w])href="[^"]*?\/monsters\/(\d+)-([a-z0-9-]+)"[^>]*>([^<]*)<\/a>/gi;

/**
 * Rewrites `<a href="/monsters/17028-swarm-of-bats">swarms of bats</a>` as
 * "swarm of bats;swarms of bats", and collects each creature's id under its lower-case name.
 */
export function monsterLinksToResidue(html: string): { html: string; ids: Map<string, number> } {
  const ids = new Map<string, number>();
  const rewritten = `${html ?? ""}`.replace(MONSTER_LINK, (_whole, id: string, slug: string, label: string) => {
    const name = slug.replace(/-s-/g, "'s ").replace(/-s$/, "'s").replace(/-/g, " ").trim();
    ids.set(name.toLowerCase(), Number(id));
    return `${name};${label.trim() || name}`;
  });
  return { html: rewritten, ids };
}

const NUMBER_WORDS: Record<string, string> = {
  a: "1", an: "1", one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9", ten: "10", twelve: "12",
};

const COUNT = "\\d+d\\d+(?: ?[+] ?\\d+)?|\\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve";

// what the monster does to bring them: "summons", "magically calls", "animates", "disgorges",
// "causes ... to appear", "chance of summoning", "shouts for aid and"
// "remains animate for 1 day" is the adjective, so a bare "animate" only calls when a count follows
// "where it magically transforms into an ice mephit (see its entry ...)": a thrown object becoming a
// creature with a stat block, which a monster changing its own shape never points to
const VERB = `summon(?:s|ing)?|calls?(?: forth| up(?! to))?|animates|animate(?= (?:up to )?(?:${COUNT}) )|disgorges?|regurgitates?|conjures?|releases?|caus(?:es?|ing)|shouts? for aid and|transforms? into(?= (?:an?|one) [\\w'; -]{2,40}? \\(see its entry\\b)`;

// a creature name runs until the list moves on or the sentence turns to something else
const NAME_END = "(?=,|;\\s| or | and |\\.|\\s\\(|:| that | who | whom | which | in | into | to | with | made | bound | within | from | appears?\\b| arrives?\\b| under |$)";

// "2d4 swarm of bats;swarms of bats or swarm of rats;rats": a creature with no count of its own is
// only read straight after a list separator, and only when it carries the tag residue
const ITEM = new RegExp(
  `(?:(?:\\b(up to) )?\\b(${COUNT}) |(?<=, or |, | or | as )(?!(?:or|and|he|she|it|they) ))((?:[A-Za-z][\\w'-]*)(?: [\\w'-]+){0,5}?(?: \\([^)]{1,40}\\))? ?(?:;[\\w'][\\w' -]*?)?)${NAME_END}`,
  "gi",
);

const CR_ITEM = new RegExp(
  `\\b(${COUNT}) ([a-z]+?)s? (?:with|that has|of) (?:a )?challenge rating (?:of )?(\\d+(?:/\\d+)?) or lower`,
  "i",
);

// creature words a challenge-rating summon can name, as dnd5e creature types
const CR_TYPES: Record<string, TCreatureTypes> = {
  demon: "fiend", devil: "fiend", fiend: "fiend", yugoloth: "fiend", plant: "plant", beast: "beast",
  elemental: "elemental", undead: "undead", fey: "fey", celestial: "celestial", aberration: "aberration",
  construct: "construct", dragon: "dragon", monstrosity: "monstrosity", ooze: "ooze", giant: "giant",
};

// words that follow a count without being a creature: "one of the following", "1 minute", "a
// Short or Long Rest" from the feature's own title, "an unoccupied space"
const NOT_A_CREATURE = /^(?:of\b|and\b|minute|hour|round|day|turn|action|bonus|creature|target|point|space|time|use|feet|foot|mile|percent|additional|other|more|or\b|size|type|kind|short\b|long\b|magical\b|unoccupied|summoned|called|dead\b|corpse|ally\b|mount\b|number|total|result|d\d)/i;

// a noun after one of these belongs to the sentence, not to the list: "the spirit of a Thayan
// assassin", "by an infernal contract", "in an unoccupied space"
const AFTER_PREPOSITION = /\b(?:of|by|to|on|with|from|in|at|for|as) $/i;

function toCount(raw: string): string {
  const lower = raw.toLowerCase();
  return NUMBER_WORDS[lower] ?? lower.replace(/\s*\+\s*/, " + ");
}

function titleCase(name: string): string {
  return name.replace(/\b([a-z])(\w*)/g, (whole: string, first: string, rest: string, offset: number) => {
    // a possessive "s" continues its word ("Death's Head", not "Death'S Head"); "O'Brien" does not
    if (whole === "s" && (/['’]/).test(name[offset - 1] ?? "")) return whole;
    return ["of", "the", "and", "in"].includes(whole) ? whole : `${first.toUpperCase()}${rest}`;
  }).replace(/^./, (first) => first.toUpperCase());
}

function singular(name: string): string {
  if ((/wolves$/i).test(name)) return name.replace(/ves$/i, "f");
  return (/[^s]s$/i).test(name) ? name.slice(0, -1) : name;
}

/**
 * "swarm of rats;rats" names the singular, and "specter (MCDM);specter" keeps the book suffix the
 * compendium uses. "zombie (see the Monster Manual )" marks a stat block as surely as the residue
 * does, and "hunting hounds (use the Wolf stat block)" names the block to use.
 */
function creatureName(raw: string): { name: string; tagged: boolean } {
  const useBlock = (/\(use the ([\w' -]+?) stat ?block/i).exec(raw);
  if (useBlock) return { name: titleCase(useBlock[1].trim()), tagged: true };
  const seeBook = (/\((?:see|both|all)\b/i).test(raw);
  const tagged = raw.includes(";") || seeBook;
  const singular = raw.split(";")[0]
    .replace(/\s*\((?:see|both|all|lacks?|use)\b[^)]*\)?/i, "")
    .replace(/^(?:normal|ordinary) /i, "")
    .replace(/\s+/g, " ")
    .trim();
  return { name: titleCase(singular), tagged };
}

/** Feet to where the creatures appear: "within 60 feet of it", "within 30 feet of the necromancer". */
export function parseSummonRange(text: string): string | null {
  const appear = (/(?:appears?|arrives?|spaces?|summons?)[^.]{0,120}?within (\d+) feet/i).exec(text);
  return appear?.[1] ?? (/within (\d+) feet/i).exec(text)?.[1] ?? null;
}

/** How long they stay: "remain for 1 hour", "Each lasts for 1 hour", "vanishes after 1 minute". */
export function parseSummonDuration(text: string): { value: string; units: TDurationUnit } | null {
  const match = (/(?:remains?|lasts?|vanish(?:es)?|disappears?|dissipates?|persists?)[^.]{0,40}?(?:for|after) (\d+|an?|one) (round|minute|hour|day)s?/i).exec(text);
  if (!match) return null;
  return { value: NUMBER_WORDS[match[1].toLowerCase()] ?? match[1], units: match[2].toLowerCase() as TDurationUnit };
}

/**
 * The creatures a feature calls, with how many, how far away, for how long, and the chance of it
 * working when the text gives one. Null when the text names none.
 *
 * `selfName` is the summoner's own name, for "1d4 mephits of its kind".
 *
 * The pipeline, in order:
 * 1. Normalise the text (soft hyphens, curly apostrophes, run-together paragraphs) and split it
 *    into sentences.
 * 2. Walk the sentences. A sentence is read when it has a calling verb (VERB: "summons",
 *    "calls forth", "animates"...) or, until a certain creature is found, when it only says
 *    something appears ("Up to five skeletons appear in unoccupied spaces"). The clause after the
 *    verb is scanned for:
 *    - "N <creatures> of its kind", which names the summoner itself and ends the walk;
 *    - a challenge-rating pick ("a demon of challenge rating 5 or lower"), kept as `challenge`;
 *    - a list of count-and-name items (ITEM). Nouns that are not creatures (NOT_A_CREATURE:
 *      "corpses", "minutes"...), counts after a preposition and adjective runs are skipped; an
 *      "or" between two names shares the first count; a plural after a count of several is cut
 *      back to its singular unless the tag residue already gives the singular.
 *    A name carrying the tag residue, or one vouched for by "(both appear in ...)", is `certain`.
 * 3. When any name is certain, the uncertain ones (usually ordinary nouns) are dropped.
 * 4. With no names at all, fall back to what the creature becomes ("rises as a zombie") or to a
 *    stand-in stat block ("use the statistics of a giant wasp"); a stand-in also renames a single
 *    creature found in step 2.
 * 5. Untagged names are only trusted when the text says the creatures turn up somewhere
 *    ("appears", "unoccupied space"); otherwise the result is null.
 * 6. Read the extras: the summoning's own percent chance, an arrival delay in rounds, the range
 *    (from the sentence that named the creatures, then anywhere) and the duration.
 */
export function parseSummon(source: string, selfName = "") {
  const text = `${source ?? ""}`
    .replace(/\u00AD/g, "")
    .replace(/\u2019/g, "'")
    // the monster parser's text runs paragraphs together with nothing between them
    .replace(/([a-z)])([.:])(?=[A-Z])/g, "$1$2 ")
    .replace(/\s+/g, " ");
  const sentences = text.split(/(?<=[.:]) /);
  const verb = new RegExp(`\\b(?:${VERB})\\b`, "i");

  const creatures: { name: string; count: string; upTo: boolean; certain?: boolean }[] = [];
  let challenge: { count: string; cr: string; types: TCreatureTypes[] } | null = null;
  let tagged = false;

  // "twelve skeletons rise from its remains" when the monster drops to 0 hit points
  const appearing = /\b(?:appears?|arises?) in (?:an? |the )?(?:nearest )?unoccupied|\barrives?\b|\brises? from (?:its|the) remains\b/i;

  let foundAt = -1;
  for (const [index, sentence] of sentences.entries()) {
    // "Up to five skeletons or zombies appear in unoccupied spaces" has no verb of calling
    const called = verb.exec(sentence);
    // once something is called, only another calling sentence adds to it ("can call 3d6 wolves instead")
    if (!called && (creatures.some((creature) => creature.certain) || !appearing.test(sentence))) continue;
    const clause = (called ? sentence.slice(called.index + called[0].length) : sentence)
      .replace(/\bits choice of /i, "");

    const kind = (new RegExp(`\\b(${COUNT}) [\\w' -]{2,40}? of its kind`, "i")).exec(clause);
    if (kind && selfName) {
      creatures.push({ name: selfName.replace(/\s*\([^)]*\)\s*$/, "").trim(), count: toCount(kind[1]), upTo: false, certain: true });
      tagged = true;
      break;
    }

    const byRating = CR_ITEM.exec(clause);
    if (byRating && !challenge) {
      const type = CR_TYPES[byRating[2].toLowerCase()];
      challenge = { count: toCount(byRating[1]), cr: byRating[3], types: type ? [type] : [] };
    }

    let lastCount: string | null = null;
    let lastUpTo = false;
    const listStart = creatures.length;
    for (const match of clause.matchAll(ITEM)) {
      const raw = match[3].trim();
      const before = clause.slice(0, match.index ?? 0);
      if (!match[2] && !raw.includes(";")) continue;
      if (NOT_A_CREATURE.test(raw) || (/challenge rating/i).test(raw)) {
        // "up to six corpses ... rise as skeletons, zombies, or ghouls": the count is the corpses'
        if (match[2]) {
          lastCount = toCount(match[2]);
          lastUpTo = Boolean(match[1]);
        }
        continue;
      }
      if (match[2] && !match[1] && AFTER_PREPOSITION.test(before)) continue;
      if (byRating && raw.toLowerCase().startsWith(byRating[2].toLowerCase())) continue;
      const parsed = creatureName(raw);
      // "one jewel-encrusted, fiendish animated armor": a lone compound word before a comma is the
      // first of a run of adjectives, not a name
      const after = clause.slice((match.index ?? 0) + match[0].length);
      if (!parsed.tagged && (/^[\w']+-[\w'-]+$/).test(raw) && after.startsWith(", ")) continue;
      // "animates a soul tattoo on its body that becomes a Shadow": the vessel, not the creature
      if ((/^ (?:that|which) (?:becomes?|turns? into|transforms? into)\b/i).test(after)) continue;
      if (!parsed.name || creatures.some((creature) => creature.name === parsed.name)) continue;
      // an "or" between two creatures shares the count in front of the first
      const count = match[2] ? toCount(match[2]) : lastCount ?? "1";
      const upTo = match[2] ? Boolean(match[1]) : lastUpTo;
      lastCount = count;
      lastUpTo = upTo;
      tagged = tagged || parsed.tagged;
      // the residue gives the singular; a bare plural after a count of several has to be cut back
      const name = !parsed.tagged && count !== "1" ? singular(parsed.name) : parsed.name;
      creatures.push({ name, count, upTo, certain: parsed.tagged || !(/^an?$/i).test(match[2] ?? "") });
      if (foundAt < 0) foundAt = index;
    }
    // "(both appear in the Monster Manual )" after the last name vouches for the whole list
    if ((/\((?:both|all) appear/i).test(clause)) {
      for (const creature of creatures.slice(listStart)) creature.certain = true;
    }
  }

  // beside creatures the text marks as stat blocks, "a high-frequency cry" is just a noun
  if (creatures.some((creature) => creature.certain)) {
    for (let i = creatures.length - 1; i >= 0; i--) if (!creatures[i].certain) creatures.splice(i, 1);
  }

  // "2d4 giant bees (use the statistics of a giant wasp)", "the mount uses the stat block of an elk"
  // "These trees have the same statistics as a treant", "Each tree uses the Treant stat block",
  // "A boulder has statistics like those of a galeb duhr"
  // a named stand-in may carry no article ("the same statistics as Oakheart"); "any beast" and "the
  // beast it is imitating" name no creature, so the first reference that does is taken
  const standIn = [...text.matchAll(/(?:uses? the (?:statistics|stat block) of|ha(?:s|ve) the same statistics as|ha(?:s|ve) statistics like those of) (?:an? |the )?([\w' -]+?)(?=[).,;]| \(| with | except)|uses? the ([\w' -]+?) stat ?block/gi)]
    .find((match) => !(/^(?:any|its|his|her|their|this|that)\b|\b(?:it|he|she|they) (?:is|was|has|had|can|could|will|would|are|were)\b/i)
      .test(match[1] ?? match[2])) ?? null;
  const several = (/\bone or two\b/i).test(text);

  if (creatures.length === 0 && !challenge && sentences.some((sentence) => verb.test(sentence) || appearing.test(sentence))) {
    // what arrives is named by what it becomes: "appears as a wraith (see the Monster Manual )",
    // "become awakened tree;awakened trees", "rises as a zombie (MCDM);zombie"
    const becomes = (/\b(?:appears?|rises?|becomes?) (?:as )?(?:an? )?((?:[a-z][\w'-]*)(?: [\w'-]+){0,3}?(?: \([^)]{1,40}\))? ?(?:;[\w' -]+?)?)(?=,|\.| \(| in | for | under |$)/i).exec(text);
    const named = becomes ? creatureName(becomes[1].trim()) : null;
    if (named?.tagged || (named && (/\(see\b/i).test(text.slice(becomes?.index ?? 0, (becomes?.index ?? 0) + becomes![0].length + 8)))) {
      creatures.push({ name: named.name, count: several ? "2" : "1", upTo: several });
      tagged = true;
    } else if (standIn) {
      creatures.push({ name: titleCase((standIn[1] ?? standIn[2]).trim()), count: several ? "2" : "1", upTo: several });
      tagged = true;
    }
  }

  if (creatures.length === 0 && !challenge) return null;

  if (standIn && creatures.length === 1) {
    creatures[0].name = titleCase((standIn[1] ?? standIn[2]).trim());
    tagged = true;
  }

  // without the tag residue, the text has to say the creatures turn up somewhere ("a swarm of
  // poisonous snakes, which occupies the same space as the sea fury")
  const arrives = (/\bappears?\b|\barrives?\b|unoccupied space|\bsummoned (?:creature|\w+)|\bcalled (?:creature|\w+)|\boccup(?:y|ies) the same space as\b/i).test(text);
  if (!tagged && !challenge && !arrives) return null;

  // the chance of the summoning itself, not of something the summoned creature later does
  const chance = (/(\d+) percent chance (?:of (?:magically )?(?:summoning|calling|success)|that (?:\d|an?\b|one\b))/i).exec(text)?.[1] ?? null;
  const delay = (/arrives? in (\d+d\d+|\d+) rounds?/i).exec(text)?.[1] ?? null;

  return {
    creatures,
    // true when a name carries the tag residue or names its stat block, false when every name
    // is only what followed a count
    tagged,
    challenge: creatures.length === 0 ? challenge : null,
    // a feature with several options has several ranges; the one that counts is said with the creatures
    range: parseSummonRange(sentences.slice(Math.max(foundAt, 0), Math.max(foundAt, 0) + 2).join(" ")) ?? parseSummonRange(text),
    duration: parseSummonDuration(text),
    chance,
    delay,
  };
}

// "becomes a Werewolf under the DM's control", "rises 24 hours later as a Zombie under the wight's
// control", "rises as a ghoul (see the Monster Manual ) under the nabassu's control", "rises as a
// lemure 1 hour later under the control of the nearest non-lemure devil"
const RISE = /\b(becomes?|rises?|reanimates?)\b(?: [^.;]{0,50}?)? (?:as )?an? ([A-Za-z][A-Za-z'’-]*(?: [A-Za-z'’-]+){0,4}?(?: \([^)]{1,40}\))?(?:;[A-Za-z'’ -]+?)?)(?: (?:\d+|an?|one|two|three|four|six|eight|twelve|twenty-four) (?:minutes?|hours?|days?) later)? (?:that is )?under (?:the control of\b|(?:his|her|its|their) control\b|[^.]{1,40}?['’]s?['’]? control\b)/i;

// "an undead shadow rises from its corpse and acts immediately after the dragon in the initiative
// count. The shadow is under the dragon's control": the creature first, its control said after (by
// any short name, "The shade is under"); a linked name keeps its residue ("a gloom shade;Gloom Shade")
const RISE_FROM = /\b(?:an?|one) (?:undead )?([A-Za-z][A-Za-z'’-]*(?: [A-Za-z'’-]+){0,2}?(?:;[A-Za-z'’ -]+?)?) (rises?) from (?:its|the|their|that) (?:corpse|body|remains)\b[^.]*\. The ([^.]{1,120}?) is under (?:the control of\b|(?:his|her|its|their) control\b|[^.]{1,40}?['’]s?['’]? control\b)/i;

// "The target's spirit rises as a Specter in the space of its corpse or in the nearest unoccupied
// space. The specter is under the wraith's control": the creature, then where it appears, with its
// control in the next sentence, opened by the risen creature's noun ("The head is under", "This
// specter is under")
const RISE_AS = /\b(rises?|becomes?) as an? ([A-Za-z][A-Za-z'’-]*(?: [A-Za-z'’-]+){0,3}?(?:;[A-Za-z'’ -]+?)?) (?:in|at|on|within)\b[^.]*\. (?:The|This) ([^.]{1,120}?) is under (?:the control of\b|(?:his|her|its|their) control\b|[^.]{1,40}?['’]s?['’]? control\b)/i;

// a 2024 outcome label opening a sentence
const OUTCOME_LABEL = /^(?:Failure or Success|Success or Failure|Failure|Success):\s*/i;

// a death that sets up the rise in the next sentence ("If the target is reduced to 0 Hit Points by
// this attack, it dies and its head is lopped off. The head rises as ...")
const RISE_PREREQUISITE = /^(?:If|When)\b[^.]*\b(?:dies|die|killed|slain|reduced to 0|drops? to 0)\b/i;

// a rise sentence that gives its own condition ("If the moon is full, its shadow rises as ...", "A
// creature slain by this attack rises as ...")
const RISE_OWN_CONDITION = /^(?:If|When|Whenever)\b|\b(?:dies|killed|slain|reduced to 0)\b/i;

// what a victim turns into without naming a stat block
const NOT_A_STAT_BLOCK = /^(?:creature|npc|construct|thrall|humanoid|undead|servant|minion)$/i;

/**
 * A creature that a kill or a curse turns into a new one under the monster's (or the DM's)
 * control: "If the cursed target drops to 0 Hit Points, it instead becomes a Werewolf under the
 * DM's control", "A Humanoid slain by this attack rises 24 hours later as a Zombie under the
 * wight's control". `verb` is "become" or "rise", for the activity's name; `sentence` is the
 * sentence that says when it happens. The first of `parseRises`.
 */
export function parseRise(source: string): { name: string; verb: "become" | "rise"; sentence: string } | null {
  return parseRises(source)[0] ?? null;
}

/**
 * Every rise the text names, one per creature, in order: "If a Humanoid dies while infected ...,
 * it rises 1 minute later as a nihilethic zombie under the nihileth's control. If a Large giant or
 * monstrosity dies ..., it rises 1 minute later as a nihilethic dominator under ..." is two. A
 * creature named again with another trigger keeps both sentences.
 */
export function parseRises(source: string): { name: string; verb: "become" | "rise"; sentence: string }[] {
  // paragraphs joined with no space ("reduced to 0.A humanoid slain") split as sentences
  const text = source.replace(/\s+/g, " ").replace(/(?<=[a-z0-9)][.!?])(?=[A-Z])/g, " ").trim();
  const rises: { name: string; verb: "become" | "rise"; sentence: string }[] = [];
  const found = [
    ...[...text.matchAll(new RegExp(RISE.source, "gi"))]
      .map((match) => ({ index: match.index, length: match[0].length, verb: match[1], creature: match[2] })),
    // the control sentence opens on the risen creature's noun ("The gloom shade", "The shade acts
    // ... and", "The wight, acting ..."), not another creature's ("A ghoul rises ... The wight is
    // under", "A frost wight rises ... The frost giant is under")
    ...[...text.matchAll(new RegExp(RISE_FROM.source, "gi"))]
      .filter((match) => {
        const noun = match[1].split(";").pop()!.toLowerCase().split(/[^a-z'’-]+/).filter(Boolean).pop();
        return !!noun && match[3].toLowerCase().split(/[^a-z'’-]+/).filter(Boolean).slice(0, 3).includes(noun);
      })
      .map((match) => ({ index: match.index, length: match[0].length, verb: match[2], creature: match[1] })),
    // here the control sentence's subject ends on the risen creature's noun ("The head", "The
    // haze husk"), not on a title holding it ("The frost wight hunter")
    ...[...text.matchAll(new RegExp(RISE_AS.source, "gi"))]
      .filter((match) => {
        const noun = match[2].split(";").pop()!.toLowerCase().split(/[^a-z'’-]+/).filter(Boolean).pop();
        return !!noun && match[3].split(",")[0].toLowerCase().split(/[^a-z'’-]+/).filter(Boolean).pop() === noun;
      })
      .map((match) => ({ index: match.index, length: match[0].length, verb: match[1], creature: match[2], prerequisite: true })),
  ].sort((a, b) => a.index - b.index);
  for (const match of found) {
    const { name } = creatureName(match.creature.trim());
    if (!name || NOT_A_STAT_BLOCK.test(name)) continue;
    const stop = text.lastIndexOf(". ", match.index);
    let start = stop === -1 ? 0 : stop + 2;
    // "If the target is reduced to 0 Hit Points by this attack, it dies and its head is lopped off.
    // The head rises as ...": the sentence before gives the condition
    const own = text.slice(start, text.indexOf(".", match.index) + 1 || undefined).replace(OUTCOME_LABEL, "");
    if ("prerequisite" in match && stop !== -1 && !RISE_OWN_CONDITION.test(own)) {
      const before = text.lastIndexOf(". ", stop - 1);
      const previous = text.slice(before === -1 ? 0 : before + 2, stop + 1).replace(OUTCOME_LABEL, "");
      if (RISE_PREREQUISITE.test(previous)) start = before === -1 ? 0 : before + 2;
    }
    const end = text.indexOf(".", match.index + match.length);
    // a residue name ("specter (MCDM);specter") is quoted as the text shows it
    const shown = match.creature.includes(";") ? match.creature.split(";").pop()!.trim() : match.creature;
    const sentence = text.slice(start, end === -1 ? undefined : end + 1).replace(match.creature, shown).trim()
      // a 2024 outcome label opens the sentence ("Failure or Success: A Humanoid reduced to 0 ...")
      .replace(OUTCOME_LABEL, "");
    // "it instead becomes a werepanther ... (use the Weretiger stat block)": the stat block names
    // the creature to summon
    const statBlock = (/\(use the ([A-Z][\w'’ -]*?) stat block\)/).exec(sentence)?.[1];
    const risen = statBlock ? (creatureName(statBlock).name || name) : name;
    const known = rises.find((rise) => rise.name.toLowerCase() === risen.toLowerCase());
    if (known) {
      if (!known.sentence.includes(sentence)) known.sentence = `${known.sentence} ${sentence}`;
      continue;
    }
    rises.push({ name: risen, verb: (/^become/i).test(match.verb) ? "become" : "rise", sentence });
  }
  return rises;
}
