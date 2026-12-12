import { logger, utils } from "../../../lib/_module";
import { DDBDescriptions, SystemHelpers } from "../../lib/_module";
import DDBMonsterFeature from "./DDBMonsterFeature";
import { SAVE_OR_RECURRING_DAMAGE_CONTEXT, isDamageTypeChoice, parseMonsterDamageModes, tokenDice } from "./MonsterDamageModes";

// a DAMAGE_EXPRESSION match; the regex uses named groups so `groups` is always present
type TDamageMatch = RegExpExecArray & { groups: NonNullable<RegExpExecArray["groups"]> };

/**
 * Drops the hit points of a thrown net or bola ("Dealing 15 slashing damage to the net (AC 12)
 * destroys it"): damage a creature deals to free a target, not damage the attack deals.
 */
function withoutEntanglerDamage(matches: TDamageMatch[], text: string): TDamageMatch[] {
  return matches.filter((dmg) => !(/^\s*to (?:the|a) (?:net|bola)\b/i).test(text.slice((dmg.index ?? 0) + dmg[0].length)));
}

export class DDBMonsterDamage {

  ddbMonsterFeature: DDBMonsterFeature;
  versatile: boolean;
  levelBonus: boolean;
  profBonus: boolean;
  damageParts: IDDBMonsterActionDataDamagePart[];
  healingParts: IDDBMonsterActionDataHealingPart[];
  versatileParts: I5eDamagePart[];
  saveParts: I5eDamagePart[];
  additionalActivities: IAdditionalActivityOutline[];


  // "+ the spell's level" (most summons) or "plus this spell's level" (Summon Fiend's Death Throes)
  static SPELL_LEVEL = /(?:the|this) spell[’']s level/i;

  static SPELL_LEVEL_TERM = /\s*(?:\+|plus)\s*(?:the|this) spell[’']s level/gi;

  // Adjustments
  // removed space in damage detection this might be a problem, for 2024 Summon Construct
  // the trailing "plus ..." is lazy: unbracketed companion text such as "2d4 + 2 plus your
  // Constitution modifier Piercing damage" would otherwise swallow the damage type, and "damage
  // bonus" ("plus your Rage Damage bonus") is part of that text, not the end of the damage.
  // A dice-less sum after a flat amount ("2 (1 + 1) Slashing damage") is skipped, so the flat
  // amount is the damage
  // eslint-disable-next-line no-useless-escape
  static DAMAGE_EXPRESSION = new RegExp(/(?<prefix>(?:takes|saving throw or take\s+)|(?:[\w]*\s+))(?:(?<diceminor>[0-9]+))?(?:\s*\([0-9]+(?:\s*[-+]\s*[0-9]+)+\))?(?:\s*\(?(?<dice>[0-9]*d[0-9]+(?:\s*(?:[-+]|plus)\s*(?:[0-9]+|PB|(?:the|this) spell[’']s level))*(?:\s+plus [^\)]+?)?)\)?)?\s*(?<type>[\w]*?|[\w]* or [\w]*?)\s*damage(?!\s+bonus)(?: when used with | if (?:used|wielded) with )?(?<suffix>\s?two hands|\s?at the start of|\son a failed save)?/gi);

  // "The target gains 10 (3d6) Temporary Hit Points", or a flat amount the feature gives once ("and
  // the mage gains 6 temporary hit points"). A flat "gains 5 temporary hit points at the start of
  // each of its turns" is a lasting effect, not a roll.
  static TEMP_HP_EXPRESSION = /\bgains?\s+(?:(?:\d+\s*)?\((\d+d\d+(?:\s*[-+]\s*\d+)?)\)\s+temporary hit points|(\d+)\s+temporary hit points\b(?!\s+(?:at the (?:start|end) of|for each|per|equal)))/i;

  /** The rolled form of {@link TEMP_HP_EXPRESSION} alone. */
  static TEMP_HP_DICE_EXPRESSION = /\bgains?\s+(?:\d+\s*)?\((\d+d\d+(?:\s*[-+]\s*\d+)?)\)\s+temporary hit points/i;

  /**
   * The grant a feature's temporary hit points are read from: a rolled grant wherever it is, which
   * is the roll the feature makes, or else the first flat one.
   */
  static tempHpMatch(text: string): RegExpExecArray | null {
    return DDBMonsterDamage.TEMP_HP_DICE_EXPRESSION.exec(text) ?? DDBMonsterDamage.TEMP_HP_EXPRESSION.exec(text);
  }

  /** The sentence holding {@link tempHpMatch}'s grant, so its subject and trigger are that grant's, or "". */
  static tempHpSentence(text: string): string {
    const sentences = text.split(/(?<=[.!?])\s+/);
    return sentences.find((part) => DDBMonsterDamage.TEMP_HP_DICE_EXPRESSION.test(part))
      ?? sentences.find((part) => DDBMonsterDamage.TEMP_HP_EXPRESSION.test(part))
      ?? "";
  }

  /** The text of a sentence before its {@link tempHpMatch} grant: the grant's subject. */
  static beforeTempHp(sentence: string): string {
    return sentence.slice(0, DDBMonsterDamage.tempHpMatch(sentence)?.index ?? 0);
  }

  /** "if it escapes from the grapple", "if the target tries to escape": damage that waits on the escape. */
  static ESCAPE_DAMAGE_CLAUSE = /\bif (?:it|the target|the creature|that creature) (?:escapes|tries to escape)\b/i;

  /**
   * The text before a roll, from its sentence's start, naming its turn boundary first: "At the start
   * of each of its turns, the target takes", "Instead, at the end of each of the creature's turns, the
   * held target takes", "..., and at the start of each of its turns, the target takes".
   */
  static LEADING_TURN_BOUNDARY = /(?:^\s*|,\s*(?:and |then )?)at the (?<point>start|end) of each of\b[^.]*$/i;

  // Tome of Beasts writes "regains 10 hp at the start of its turn"
  static REGAIN_EXPRESSION = new RegExp(/(regains|regaining|regain)\s+?(?:([0-9]+)(?![0-9]*d))?(?: *\(?([0-9]*d[0-9]+(?:\s*[-+]\s*[0-9]+)??)\)?)?\s+(?:hit\s+points|hp\b)/i);
  hit: string;
  splitSaves: boolean;
  templateType: string;
  saves: { type: string | null; hit: string };
  hitsMatch: string[] = [];
  hitMatches: TDamageMatch[] = [];
  damageModes: (IMonsterDamageMode & { damageParts: IDDBMonsterActionDataDamagePart[]; criticalDamage: string })[] = [];
  damageModeWarnings: string[] = [];
  /** The critical bonus formula every attack of the hit adds on a critical hit, or "". */
  criticalDamage = "";
  /** The critical bonus applies to creatures only, so an "Attack against Object" mode leaves it out. */
  criticalCreatureOnly = false;
  normalHit = "";
  replacesVersatile = false;
  /** The condition of an "or ... damage if X" alternative kept as a Versatile activity. */
  versatileCondition = "";
  /** Damage an attack's "Miss:" or "Hit or Miss:" clause deals outside any save. */
  missParts: I5eDamagePart[] = [];
  /** "Miss Damage" or "Hit or Miss Damage". */
  missLabel = "";
  /** The miss clause's damage is the monster's own ("Hit or Miss: The fluxcharger takes ..."). */
  missSelf = false;
  /** Hit damage taken on a later turn ("takes 21 (6d6) acid damage at the start of each of its turns"). */
  recurringParts: IDDBMonsterActionDataDamagePart[] = [];
  /** The sentence the recurring damage comes from, and the turn boundary it lands on. */
  recurringCondition = "";
  recurringTiming: "turnStart" | "turnEnd" | "special" = "turnStart";
  #recurringMatches = new Set<TDamageMatch>();

  /** Where `saves.hit` starts in `hit`, when the save text is the part after a turn boundary. */
  #savesOffset: number | null = null;

  /**
   * Where an attack's "Miss:" or "Hit or Miss:" clause starts in `hit`, and the rolls in it that no
   * save asks for ("Miss: 3 (1d6) Acid damage", "Hit or Miss: The beast takes 5 (1d10) force
   * damage"). None of them is the hit's: they are their own damage activity.
   */
  #miss: { at: number; label: string; matches: TDamageMatch[] } | null = null;

  /**
   * The roll read last, wherever it went, with its printed dice from before the modifier became
   * "@mod": a type choice repeats them ("(4d6 + 4) necrotic damage or (4d6 + 4) radiant damage") and
   * is that roll's, even when it went to a "Save vs" activity rather than the hit.
   */
  #lastRoll: { dice: string; part: I5eDamagePart; entry: IDDBMonsterActionDataDamagePart | null } | null = null;

  constructor(hit: string, { ddbMonsterFeature, splitSaves = false } : { ddbMonsterFeature: DDBMonsterFeature; splitSaves?: boolean }) {
    // DDB sometimes prints "Hit:1d6 + 4" with no space (Summon Dragon's Rend); the damage expression
    // needs one before the dice
    // and sometimes doubles the brackets round a roll, "10 ((3d6)) necrotic damage"
    this.hit = hit.replace(/\bHit:(?=\S)/g, "Hit: ").replace(/\(\((\d+d\d+[^()]*)\)\)/g, "($1)");

    this.versatile = false;

    this.damageParts = [];
    this.healingParts = [];
    this.versatileParts = [];
    this.saveParts = [];
    this.levelBonus = false;
    this.profBonus = false;
    this.splitSaves = splitSaves;

    this.ddbMonsterFeature = ddbMonsterFeature;
    this.templateType = ddbMonsterFeature.templateType;

    this.saves = {
      type: null,
      hit: "",
    };

    this.additionalActivities = [];
  }


  static damageMatchSave(dmg: Pick<TDamageMatch, "groups">) {
    const savePart1 = dmg.groups.prefix && dmg.groups.prefix.includes("saving throw");
    const savePart5 = (dmg.groups.suffix ?? "").trim() == "on a failed save";
    if ((savePart5 && (dmg.groups.prefix ?? "").trim() !== "and")
        || savePart1
    ) {
      return savePart1 || savePart5;
    }
    return null;
  }

  static _getDamageTypes(text: string, dmgMatch: string): string[] {
    const typesRegex = /damage of a type chosen by (?:the )?[^:.]*?: (.*?)\./i;
    const typesMatch = typesRegex.exec(text);

    const result = new Set<string>();

    const processMatches = ((str: string) => {
      const matches = str.replace(", or ", ",").replace(" or ", ",").split(",").map((d) => d.trim().toLowerCase());

      for (const match of matches) {
        if (match.trim() !== "" && Object.keys(CONFIG.DND5E.damageTypes).includes(match.trim().toLowerCase())) {
          result.add(match.trim().toLowerCase());
        }
      }
    });

    if (dmgMatch && dmgMatch.trim() !== "") {
      processMatches(dmgMatch);
    }

    if (typesMatch && result.size === 0) {
      processMatches(typesMatch[1]);
    }

    return Array.from(result);
  }

  _generateHitMatches() {
    this.#findMissClause();
    const startEndRegex = /At the (start|end) of/ig;
    this.hitsMatch = this.hit.split(startEndRegex);
    const matches = withoutEntanglerDamage(
      [...this.hitsMatch[0].matchAll(DDBMonsterDamage.DAMAGE_EXPRESSION)] as TDamageMatch[],
      this.hitsMatch[0],
    );

    logger.debug(`${this.ddbMonsterFeature.name} Damage matches`, { hit: this.hit, matches, hitsMatch: this.hitsMatch });

    // an attack's later-turn roll after the split ("Hit: The creature clings to the target. ... at the
    // start of each of the creature's turns, the target takes N damage") joins the hit's rolls, for
    // _findRecurringHitMatches to split off; a save's roll there is the save's
    if (this.ddbMonsterFeature.isAttack && this.hitsMatch.length > 1) {
      const sentenceBefore = (dmg: TDamageMatch) => this.hit.slice(this.hit.lastIndexOf(".", dmg.index ?? 0) + 1, dmg.index ?? 0);
      const leading = ([...this.hit.matchAll(DDBMonsterDamage.DAMAGE_EXPRESSION)] as TDamageMatch[])
        .filter((dmg) => (dmg.index ?? 0) >= this.hitsMatch[0].length
          && DDBMonsterDamage.damageMatchSave(dmg) === null
          && DDBMonsterDamage.LEADING_TURN_BOUNDARY.test(sentenceBefore(dmg))
          && !(/\bsav(?:e|ing throw)\b/i).test(sentenceBefore(dmg)));
      matches.push(...leading);
    }
    this.hitMatches = this.#withoutMissRolls(matches);
    if (this.hitsMatch.length > 1) {
      this.saves.type = this.hitsMatch[1];
      this.saves.hit = this.hitsMatch[2];
      // where saves.hit starts in the hit: after "At the <start|end> of"
      this.#savesOffset = this.hitsMatch[0].length + `At the ${this.hitsMatch[1]} of`.length;
    } else {
      // "must make the following saving throw. Constitution Saving Throw: DC 15. Failure: 36 (8d8)"
      // announces the save the next one states: the split is at the stated one
      const saveRegex = /(?<!\bthe following )(saving throw)/ig;
      this.hitsMatch = this.hit.split(saveRegex);
      // where saves.hit starts in the hit: after the first "saving throw"
      if (this.hitsMatch.length > 1) this.#savesOffset = this.hitsMatch[0].length + this.hitsMatch[1].length;
      const saveMatches = withoutEntanglerDamage(
        [...this.hitsMatch[0].matchAll(DDBMonsterDamage.DAMAGE_EXPRESSION)] as TDamageMatch[],
        this.hitsMatch[0],
      );
      logger.debug(`${this.ddbMonsterFeature.name} Damage matches`, { hit: this.hit, saveMatches, hitsMatch: this.hitsMatch });
      if (this.splitSaves) this.hitMatches = this.#withoutMissRolls(saveMatches);
      this.saves.type = this.hitsMatch[1];
      this.saves.hit = this.hitsMatch[2];
    }
    // a save asked before the miss clause ends there: "Hit or Miss: The beast takes 5 (1d10) force
    // damage" after it is not the save's damage
    if (this.#miss && this.#savesOffset !== null && this.saves.hit && this.#miss.at > this.#savesOffset) {
      this.saves.hit = this.saves.hit.slice(0, this.#miss.at - this.#savesOffset);
    }
  }

  /**
   * Takes an attack's miss clause rolls out of the hit's: the save rolls there stay with the save
   * text, the others are kept for the clause's own damage activity.
   */
  #withoutMissRolls(matches: TDamageMatch[]): TDamageMatch[] {
    const at = this.#miss?.at;
    return at === undefined ? matches : matches.filter((dmg) => (dmg.index ?? 0) < at);
  }

  #findMissClause(): void {
    const miss = this.ddbMonsterFeature.isAttack ? (/\b(Hit or )?Miss\s*:/i).exec(this.hit) : null;
    if (!miss) return;
    const at = miss.index;
    // the clause's own sentence: an option list runs on after it ("Miss: A patch of green slime
    // covers ... Rot Grub Pot. ...")
    const sentenceEnd = this.hit.slice(at + miss[0].length).search(/\.(?:\s|$)/);
    const end = sentenceEnd < 0 ? this.hit.length : at + miss[0].length + sentenceEnd;
    const missRolls = ([...this.hit.matchAll(DDBMonsterDamage.DAMAGE_EXPRESSION)] as TDamageMatch[])
      .filter((dmg) => (dmg.index ?? 0) >= at && (dmg.index ?? 0) < end
        && (/\d+d\d+/).test(dmg.groups.dice ?? "")
        && !SAVE_OR_RECURRING_DAMAGE_CONTEXT.test(this.hit.slice(at, dmg.index ?? 0) + (dmg.groups.prefix ?? "")));
    this.#miss = { at, label: miss[1] ? "Hit or Miss Damage" : "Miss Damage", matches: missRolls };
  }

  /** The miss clause's own rolls, for the feature's damage activity beside the attack. */
  _generateMissDamage() {
    if (!this.#miss) return;
    this.missParts = this.#miss.matches.map((dmg) => {
      const { finalDamage } = this._getHitMatchDamage(dmg, { printedBonus: true });
      if (!finalDamage) return null;
      return SystemHelpers.buildDamagePart({
        damageString: finalDamage,
        types: DDBMonsterDamage._getDamageTypes(this.hit, dmg.groups.type),
        stripMod: false,
      });
    }).filter((part) => part !== null);
    this.missLabel = this.#miss.label;
    const clause = this.hit.slice(this.#miss.at).replace(/^[^:]*:\s*/, "");
    // "Hit or Miss: The fluxcharger takes 5 (1d10) force damage" hurts the monster itself
    // ("the creature takes" is the target)
    this.missSelf = (/^the (?!target\b|creature\b)[\w'’ -]+? takes\b/i).test(clause);
  }

  /**
   * The formula of a damage match. Attack and save rolls swap a bonus equal to the action's ability
   * modifier for `@mod`; `printedBonus` keeps the printed number, for a standalone damage activity,
   * which has no ability for `@mod` to read.
   */
  _getHitMatchDamage(dmg: TDamageMatch, { printedBonus = false } = {}) {
    let damage;

    const hasProfBonus = dmg.groups.dice?.includes(" + PB") || dmg.groups.dice?.includes(" plus PB");
    const profBonus = hasProfBonus ? "@prof" : "";
    const levelBonus = dmg.groups.dice && DDBMonsterDamage.SPELL_LEVEL.test(dmg.groups.dice); // ? "@item.level" : "";


    if (hasProfBonus || levelBonus) {
      damage = `${dmg.groups.diceminor ?? ""}${dmg.groups.dice.replace(" + PB", "").replace(" plus PB", "").replace(DDBMonsterDamage.SPELL_LEVEL_TERM, "")}`;
    } else if (dmg.groups.dice && dmg.groups.dice.startsWith("d") && dmg.groups.diceminor) {
      // tweaked for Aberrant Spirit (Mind Flayer)
      damage = `${dmg.groups.diceminor}${dmg.groups.dice}`;
    } else {
      damage = dmg.groups.dice ?? dmg.groups.diceminor;
    }

    // Make sure we did match a damage
    if (!damage) return { finalDamage: null, includesDice: false };

    const includesDiceRegExp = /[0-9]*d[0-9]+/;
    const includesDice = includesDiceRegExp.test(damage);
    const parsedDiceDamage = (this.ddbMonsterFeature.actionData && includesDice)
      ? (printedBonus
        ? utils.parseDiceString(damage.replace("plus", "+")).diceString
        : this.ddbMonsterFeature.damageModReplace(damage.replace("plus", "+")))
      : damage.replace("plus", "+");

    const finalDamage = [parsedDiceDamage, profBonus].filter((t) => t !== "").join(" + ");

    return { finalDamage, includesDice };
  }


  _generateHitMatch(dmg: TDamageMatch) {
    let other = false;
    let save = null;
    if (dmg.groups.prefix == "DC " || dmg.groups.type == "hit points by this") {
      return;
    }
    if (DDBDescriptions.damagesObjectsOnly(dmg)) return;
    const after = this.hit.slice((dmg.index ?? 0) + dmg[0].length);
    if (this._mergeDamageTypeChoice(dmg)) return;
    const leadingChoice = DDBMonsterDamage.leadingTypeChoice(this.hit, dmg);
    // check for versatile; an amount-less type list ("takes Bludgeoning, Piercing, or Slashing
    // damage from it") offers no alternative roll
    if ((dmg.groups.prefix == "or " && (/\d/).test(dmg[0]) && !leadingChoice) || dmg.groups.suffix == "two hands") {
      this.versatile = true;
      const condition = dmg.groups.prefix == "or "
        ? after.match(/^\s*(?:if|while|when)\s+(.+?)(?=[.;]|,\s*(?:plus|and)\b|$)/i)
        : null;
      if (condition && !this.versatileCondition) this.versatileCondition = condition[1].trim();
    }

    const hasProfBonus = dmg.groups.dice?.includes(" + PB") || dmg.groups.dice?.includes(" plus PB");
    const profBonus = hasProfBonus ? "@prof" : "";
    const levelBonus = dmg.groups.dice ? DDBMonsterDamage.SPELL_LEVEL.test(dmg.groups.dice) : false; // ? "@item.level" : "";

    if (hasProfBonus) this.profBonus = true;
    if (levelBonus) this.levelBonus = true;
    const { includesDice, finalDamage } = this._getHitMatchDamage(dmg);

    if (!finalDamage) return;
    const damageHasMod = finalDamage.includes("@mod");
    const damageTypes = [...new Set([
      ...(leadingChoice ? [leadingChoice] : []),
      ...DDBMonsterDamage._getDamageTypes(this.hit, dmg.groups.type),
    ])];

    // console.warn("MODS", {
    //   parsedDiceDamage,
    //   finalDamage,
    //   damageHasMod,
    // })

    // if this is a save based attack, and multiple damage entries, we assume any entry beyond the first is going into
    // versatile for damage
    // ignore if dmg.groups.prefix is and as it likely indicates the whole thing is a save
    const hasSave = DDBMonsterDamage.damageMatchSave(dmg);
    if (hasSave !== null && this.damageParts.length >= 1) {
      save = hasSave;
      other = true;
    }
    const part = SystemHelpers.buildDamagePart({ damageString: finalDamage, types: damageTypes, stripMod: false });
    // assumption here is that there is just one field added to versatile. this is going to be rare.
    const pushPart = (damagePart: IDDBMonsterActionDataDamagePart) => {
      this.damageParts.push(damagePart);
      this.#lastRoll = { dice: tokenDice(dmg), part: damagePart.part, entry: damagePart };
    };
    this.#lastRoll = { dice: tokenDice(dmg), part, entry: null };
    if (other) {
      this.additionalActivities.push({
        name: save ? "Save vs" : "Damage",
        type: save ? "save" : "damage",
        options: {
          generateDamage: true,
          damageParts: [part],
          includeBaseDamage: false,
        },
      });
    } else if (this.versatile) {
      if (this.versatileParts.length === 0) this.versatileParts.push(part);
      // so things like the duergar mind master have oddity where we might want to use a different thing
      // } else {
      //   result.damage.versatile += ` + ${finalDamage}`;
      // }
      if (dmg.groups.prefix.trim() == "plus") {
        this.versatileParts.push(part);
        pushPart({
          damageString: finalDamage,
          damageTypes,
          profBonus,
          levelBonus,
          versatile: this.versatile,
          other,
          part,
          includesDice,
          noBonus: part.bonus === "",
          damageHasMod,
        });
      }
    } else {
      pushPart({
        damageString: finalDamage,
        damageTypes,
        profBonus,
        levelBonus,
        versatile: this.versatile,
        other,
        part,
        includesDice,
        noBonus: part.bonus === "",
        damageHasMod,
      });
    }
  }

  /**
   * The first type of a choice whose first roll names no damage ("22 (4d10) fire or 22 (4d10)
   * lightning damage (the beast's choice)"): that roll is not a damage match of its own, so the "or"
   * roll carries both types rather than being an alternative.
   */
  static leadingTypeChoice(text: string, dmg: TDamageMatch): string | null {
    const index = dmg.index ?? 0;
    const types = Object.keys(CONFIG.DND5E.damageTypes).join("|");
    const lead = new RegExp(`(?:\\d+ )?\\((\\d+d\\d+(?:\\s*[+-]\\s*\\d+)?)\\) (${types}) $`, "i")
      .exec(text.slice(0, index));
    if (!lead || !isDamageTypeChoice(text, { ...dmg, index }, lead[1])) return null;
    return lead[2].toLowerCase();
  }

  /**
   * Whether this "or" roll is a type choice of the damage roll printed just before it ("10 (3d6)
   * necrotic damage or (3d6) radiant damage (the son's choice)"). The earlier roll must end at the
   * "or": in "2d6 slashing damage plus 7 (2d6) fire or (2d6) cold damage (choice)" the choice is the
   * fire roll's, not the slashing one's.
   */
  static isTypeChoiceOf(text: string, dmg: TDamageMatch, previousDice: string | undefined): boolean {
    const index = dmg.index ?? 0;
    return (/\bdamage\s*$/i).test(text.slice(0, index)) && isDamageTypeChoice(text, { ...dmg, index }, previousDice);
  }

  /** A type choice adds its type to the part before it rather than being an alternative attack. */
  _mergeDamageTypeChoice(dmg: TDamageMatch): boolean {
    const previous = this.#lastRoll;
    if (!previous || !DDBMonsterDamage.isTypeChoiceOf(this.hit, dmg, previous.dice)) return false;
    const types = DDBMonsterDamage._getDamageTypes(this.hit, dmg.groups.type) as I5eDamageType[];
    if (types.length === 0) return false;
    if (previous.entry) previous.entry.damageTypes = [...new Set([...previous.entry.damageTypes, ...types])];
    previous.part.types = [...new Set([...(previous.part.types ?? []), ...types])];
    return true;
  }

  _generateSaveParts(matches: TDamageMatch[]) {
    // a later or triggered roll is the Ongoing Damage activity's, not the failure's
    const later = this.ddbMonsterFeature.isAttack || this.recurringParts.length === 0
      ? new Set<TDamageMatch>()
      : new Set(DDBMonsterDamage.laterRolls(this.saves.hit, matches));
    // the save's text is a slice of the hit: a roll there already taken as the Ongoing Damage
    // ("At the start of each of the target's turns, it takes 2 (1d4) necrotic damage; it can then make
    // a DC 10 Constitution saving throw") is not the failure's too
    const recurringAt = new Set([...this.#recurringMatches].map((dmg) => dmg.index ?? 0));
    const taken = (dmg: TDamageMatch) => this.#savesOffset !== null && recurringAt.has(this.#savesOffset + (dmg.index ?? 0));
    let last: { dice: string; part: I5eDamagePart } | null = null;
    for (const dmg of matches) {
      if (later.has(dmg) || taken(dmg)) continue;
      if (DDBDescriptions.damagesObjectsOnly(dmg)) continue;
      const { finalDamage } = this._getHitMatchDamage(dmg);
      if (!finalDamage) continue;
      const damageTypes = DDBMonsterDamage._getDamageTypes(this.saves.hit, dmg.groups.type);
      // a type choice is one roll of either type, as on the hit
      if (last && DDBMonsterDamage.isTypeChoiceOf(this.saves.hit, dmg, last.dice)) {
        last.part.types = [...new Set([...(last.part.types ?? []), ...damageTypes])] as I5eDamageType[];
        continue;
      }
      const leading = DDBMonsterDamage.leadingTypeChoice(this.saves.hit, dmg);
      const part = SystemHelpers.buildDamagePart({
        damageString: finalDamage,
        types: [...new Set([...(leading ? [leading] : []), ...damageTypes])],
        stripMod: false,
      });
      this.saveParts.push(part);
      last = { dice: tokenDice(dmg), part };
    }
  }

  _generateOnStartEndDamage() {
    const allMatches = this.saves.hit.matchAll(DDBMonsterDamage.DAMAGE_EXPRESSION);
    const matches = [...allMatches] as TDamageMatch[];
    logger.debug(`${this.ddbMonsterFeature.name} Start/End Damage matches`, {
      type: this.saves.type?.toLowerCase(),
      hit: this.saves.hit,
      matches,
    });

    this._generateSaveParts(matches);
  }

  _generateOtherSaveDamage() {
    const allMatches = this.saves.hit.matchAll(DDBMonsterDamage.DAMAGE_EXPRESSION);
    const matches = [...allMatches] as TDamageMatch[];
    logger.debug(`${this.ddbMonsterFeature.name} Other Save Damage matches`, {
      type: null,
      hit: this.saves.hit,
      matches,
    });

    this._generateSaveParts(matches);
  }


  /** The healing part of the first "regains 10 (3d6) hit points" in a piece of text, or null. */
  static regainPart(text: string): I5eDamagePart | null {
    const regainMatch = text.match(DDBMonsterDamage.REGAIN_EXPRESSION);
    if (!regainMatch) return null;
    const damageValue = regainMatch[3] ? regainMatch[3] : regainMatch[2];
    return SystemHelpers.buildDamagePart({
      damageString: utils.parseDiceString(damageValue).diceString,
      type: "healing",
    });
  }

  /** The temporary hit point part of {@link tempHpMatch}'s grant ("gains 10 (3d6) Temporary Hit Points", "gains 6 temporary hit points"), or null. */
  static tempHpPart(text: string): I5eDamagePart | null {
    const match = DDBMonsterDamage.tempHpMatch(text);
    if (!match) return null;
    return SystemHelpers.buildDamagePart({
      damageString: utils.parseDiceString(match[1] ?? match[2]).diceString,
      type: "temphp",
    });
  }

  /** Whether {@link tempHpMatch}'s grant is a flat amount ("gains 6 temporary hit points"), not a roll. */
  static isFlatTempHp(text: string): boolean {
    const match = DDBMonsterDamage.tempHpMatch(text);
    return Boolean(match && !match[1]);
  }

  generateRegain() {
    logger.debug(`${this.ddbMonsterFeature.name} Regain matches`, { hit: this.hit });
    const part = DDBMonsterDamage.regainPart(this.hit) ?? DDBMonsterDamage.tempHpPart(this.hit);
    if (part) this.healingParts.push({ versatile: this.versatile, part });
  }

  /**
   * Hit damage whose own clause puts it on a later turn: the roll runs straight into "at the start
   * of" or "at the end of" ("takes 10 (3d6) acid damage at the start of each of its turns"), or is
   * joined by "and"/"plus" to such a roll ("takes 7 (2d6) slashing damage and 7 (2d6) necrotic
   * damage at the start of ..."). A save's damage ("saving throw or take ...") stays with the save.
   * A "the target takes X damage. At the start of ..." rider is in another sentence and is untouched.
   *
   * A save or damage trait keeps its first roll whatever its wording ("takes 20 radiant damage at
   * the start of his turn" is the trait's whole damage); a later roll on a later turn ("Failure: 16
   * (3d10) Bludgeoning damage ... and takes 10 (3d6) Necrotic damage at the start of each of its
   * turns") or behind a trigger ("For 1 minute, whenever the target takes the Magic action, it
   * takes 10 (3d6) Psychic damage") is split out the same way, so the failure does not roll it too.
   */
  /**
   * The rolls of a save or damage trait that land after its first: on a later turn ("and takes 10
   * (3d6) Necrotic damage at the start of each of its turns", "and 12 (5d4) Acid damage at the end
   * of the target's next turn") or behind a trigger ("whenever the target takes the Magic action, it
   * takes 10 (3d6) Psychic damage"). The first roll with a number is the feature's own whatever its
   * wording ("takes 20 radiant damage at the start of its turn" is a trait's whole damage), unless
   * a later-turn clause joins it to another roll; a dice-less "takes fire damage" is the trigger,
   * not a roll.
   */
  static laterRolls(text: string, matches: TDamageMatch[]): TDamageMatch[] {
    const rolled = matches.filter((dmg) => dmg.groups.dice || dmg.groups.diceminor);
    // the expression can take "at the start of" into the match's own suffix
    const turnBound = (dmg: TDamageMatch) => (dmg.groups.suffix ?? "").trim().toLowerCase() === "at the start of"
      || (/^\s*at the (?:start|end) of\b/i).test(text.slice((dmg.index ?? 0) + dmg[0].length));
    const joined = (left: TDamageMatch, right: TDamageMatch) =>
      (/^\s*,?\s*(?:and|plus)\s*$/i).test(text.slice((left.index ?? 0) + left[0].length, right.index) + right.groups.prefix);
    const later = new Set<TDamageMatch>();
    rolled.forEach((dmg, i) => {
      const index = dmg.index ?? 0;
      const sentence = text.slice(text.lastIndexOf(".", index) + 1, index);
      if (i > 0 && (turnBound(dmg) || (/\b(?:whenever|each time)\b/i).test(sentence))) later.add(dmg);
      if (!turnBound(dmg)) return;
      // "takes 28 (8d6) acid damage and 28 (8d6) force damage at the start of ..." is one later-turn
      // clause, even when it holds the feature's first roll (a swallow with no damage of its own)
      let first = i;
      while (first > 0 && joined(rolled[first - 1], rolled[first])) first--;
      if (first < i && (/^(?:takes|take|taking)\b/i).test(rolled[first].groups.prefix.trim())) {
        for (let j = first; j <= i; j++) later.add(rolled[j]);
      }
    });
    return rolled.filter((dmg) => later.has(dmg));
  }

  _findRecurringHitMatches() {
    const recurring = new Set<TDamageMatch>();
    const matches = this.hitMatches;
    if (!this.ddbMonsterFeature.isAttack) {
      for (const dmg of DDBMonsterDamage.laterRolls(this.hit, matches)) {
        if (DDBMonsterDamage.damageMatchSave(dmg) === null) recurring.add(dmg);
      }
      return recurring;
    }
    const joined = (left: TDamageMatch, right: TDamageMatch) =>
      (/^\s*,?\s*(?:and|plus)\s*$/i).test(this.hit.slice((left.index ?? 0) + left[0].length, right.index) + right.groups.prefix);
    const after = (dmg: TDamageMatch) => this.hit.slice((dmg.index ?? 0) + dmg[0].length);
    // "Instead, at the start of each of the creature's turns, the held target takes N damage" names
    // the turn before the roll, in the roll's own sentence
    const before = (dmg: TDamageMatch) => this.hit.slice(this.hit.lastIndexOf(".", dmg.index ?? 0) + 1, dmg.index ?? 0);
    const turnBound = (dmg: TDamageMatch) => (dmg.groups.suffix ?? "").trim().toLowerCase() === "at the start of"
      || (/^\s*at the (?:start|end) of\b/i).test(after(dmg))
      || DDBMonsterDamage.LEADING_TURN_BOUNDARY.test(before(dmg));
    // "A creature takes 5 (1d10) slashing damage if it escapes from the grapple or if it tries and
    // fails" is rolled when the grapple is tested, never on the hit. The later rolls share one
    // activity and one timing, so beside a turn-bound roll it stays on the hit.
    const escapeNext = new RegExp(`^\\s*${DDBMonsterDamage.ESCAPE_DAMAGE_CLAUSE.source}`, "i");
    const escapes = (dmg: TDamageMatch) => escapeNext.test(after(dmg));
    const anyTurnBound = matches.some((dmg) => DDBMonsterDamage.damageMatchSave(dmg) === null && turnBound(dmg));
    for (let i = 0; i < matches.length; i++) {
      const dmg = matches[i];
      if (DDBMonsterDamage.damageMatchSave(dmg) !== null) continue;
      if (!turnBound(dmg) && (anyTurnBound || !escapes(dmg))) continue;
      recurring.add(dmg);
      // "takes X damage and Y damage at the start of ..." is one later-turn clause; "Hit: X damage
      // and Y damage at the end of its next turn" keeps X on the hit
      let first = i;
      while (first > 0 && joined(matches[first - 1], matches[first])) first--;
      if (first < i && (/^(?:takes|take|taking)\b/i).test(matches[first].groups.prefix.trim())) {
        for (let j = first; j < i; j++) recurring.add(matches[j]);
      }
    }
    return recurring;
  }

  _generateRecurringParts() {
    for (const dmg of this.hitMatches) {
      if (!this.#recurringMatches.has(dmg)) continue;
      const { finalDamage, includesDice } = this._getHitMatchDamage(dmg, { printedBonus: true });
      if (!finalDamage) continue;
      const damageTypes = DDBMonsterDamage._getDamageTypes(this.hit, dmg.groups.type) as I5eDamageType[];
      const part = SystemHelpers.buildDamagePart({ damageString: finalDamage, types: damageTypes, stripMod: false });
      this.recurringParts.push({
        damageString: finalDamage, damageTypes, part, includesDice,
        profBonus: finalDamage.includes("@prof") ? "@prof" : "", levelBonus: false,
        versatile: false, other: false, noBonus: part.bonus === "", damageHasMod: finalDamage.includes("@mod"),
      });
    }
    const last = [...this.#recurringMatches].sort((a, b) => (b.index ?? 0) - (a.index ?? 0))[0];
    if (!last) return;
    const index = last.index ?? 0;
    const sentenceStart = Math.max(this.hit.lastIndexOf(".", index), this.hit.lastIndexOf(":", index)) + 1;
    const sentenceEnd = this.hit.indexOf(".", index + last[0].length);
    this.recurringCondition = this.hit.slice(sentenceStart, sentenceEnd < 0 ? undefined : sentenceEnd + 1).trim();
    const point = this.hit.slice(index).match(/^[^.]*?at the (start|end) of/i)?.[1]
      ?? this.hit.slice(sentenceStart, index).match(DDBMonsterDamage.LEADING_TURN_BOUNDARY)?.groups?.point;
    // a roll behind a trigger ("whenever the target takes the Magic action") waits on no turn boundary
    this.recurringTiming = !point ? "special" : point.toLowerCase() === "end" ? "turnEnd" : "turnStart";
  }

  generateDamage() {
    this._generateHitMatches();
    this.#recurringMatches = this._findRecurringHitMatches();
    for (const match of this.hitMatches) {
      if (this.#recurringMatches.has(match)) continue;
      this._generateHitMatch(match);
    }
    this._generateRecurringParts();
    this._generateMissDamage();

    if (["start", "end"].includes(this.saves.type ?? "")) {
      this._generateOnStartEndDamage();
    } else if (this.saves.type) {
      this._generateOtherSaveDamage();
    }

    this._generateDamageModes();
  }

  /** Conditional modes belong to an attack's hit, never a standalone damage trait or save. */
  _generateDamageModes() {
    if (!this.ddbMonsterFeature.isAttack || !(/\bHit:/i).test(this.hit)
      || this.ddbMonsterFeature.enricher?.noVersatile) return;
    // Save and recurring damage stay on the save-damage path: they have no clause model of their
    // own here, and their dice must never move onto a newly generated attack. A type choice ("or
    // (3d6) radiant damage (the son's choice)") was merged into the part before it. A match starts
    // at its prefix, so "saving throw or take 10 (3d6)" carries its save in the prefix.
    // the types a choice adds to the roll before it, which the rebuilt parts keep
    const choiceTypes = new Map<TDamageMatch, string[]>();
    const tokens = this.hitMatches.filter((match, i) => {
      if (!(match.groups.dice || match.groups.diceminor) || this.#recurringMatches.has(match)) return false;
      if (SAVE_OR_RECURRING_DAMAGE_CONTEXT.test(this.hit.slice(0, match.index) + (match.groups.prefix ?? ""))) return false;
      const previous = this.hitMatches[i - 1];
      if (previous && DDBMonsterDamage.isTypeChoiceOf(this.hit, match, tokenDice(previous))) {
        choiceTypes.set(previous, [...(choiceTypes.get(previous) ?? []), ...DDBMonsterDamage._getDamageTypes(this.hit, match.groups.type)]);
        return false;
      }
      const leading = DDBMonsterDamage.leadingTypeChoice(this.hit, match);
      if (leading) choiceTypes.set(match, [...(choiceTypes.get(match) ?? []), leading]);
      return true;
    });
    const result = parseMonsterDamageModes(this.hit, tokens);
    this.damageModeWarnings = result.warnings;
    if (result.modes.length === 0 && result.normal.length === tokens.length) return;

    const parts = tokens.map((match): IDDBMonsterActionDataDamagePart | null => {
      const { finalDamage, includesDice } = this._getHitMatchDamage(match);
      if (!finalDamage) return null;
      const damageString = finalDamage.replace(/\s+/g, " ").trim();
      const damageTypes = [...new Set([...DDBMonsterDamage._getDamageTypes(this.hit, match.groups.type), ...(choiceTypes.get(match) ?? [])])];
      const part = SystemHelpers.buildDamagePart({ damageString, types: damageTypes,
        stripMod: false });
      return {
        part, damageString, damageTypes, includesDice,
        profBonus: damageString.includes("@prof") ? "@prof" : "",
        levelBonus: DDBMonsterDamage.SPELL_LEVEL.test(match.groups.dice ?? ""),
        versatile: false, other: false, noBonus: part.bonus === "", damageHasMod: damageString.includes("@mod"),
      };
    });
    if (parts.some((part) => part === null)) return;
    const select = (indices: number[]) => indices.map((index) => parts[index]!);
    if (result.versatile.length > 0) {
      // a true two-handed alternative stays the Versatile attack beside the modes
      this.replacesVersatile = false;
      this.versatileParts = select(result.versatile).map((part) => part.part);
      this.versatileCondition = "";
      this.versatile = true;
    } else {
      this.replacesVersatile = this.versatileParts.length > 0;
      this.versatileParts = [];
      this.versatile = false;
    }
    this.damageParts = select(result.normal);
    this.normalHit = result.normalText;
    const primaryTypes = this.damageParts[0]?.damageTypes ?? [];
    this.criticalDamage = this.#criticalFormula(tokens, result.critical?.parts ?? [], result.critical?.dice ?? [], primaryTypes);
    this.criticalCreatureOnly = result.critical?.creatureOnly ?? false;
    this.damageModes = result.modes.map((mode) => ({
      ...mode,
      damageParts: select(mode.parts),
      criticalDamage: this.#criticalFormula(tokens, mode.critical, [], select(mode.parts)[0]?.damageTypes ?? primaryTypes),
    }));
  }

  /**
   * A critical bonus formula from critical-only rolls. dnd5e adds the bonus to the first damage
   * roll, so an extra of another type carries it as flavor ("2d8[necrotic]"), which dnd5e reads
   * as that term's damage type.
   */
  #criticalFormula(tokens: TDamageMatch[], indices: number[], dice: string[], primaryTypes: string[]): string {
    const terms = indices.map((index) => {
      const match = tokens[index];
      const roll = (match.groups.dice ?? match.groups.diceminor ?? "").replace(/\s+/g, "");
      const type = DDBMonsterDamage._getDamageTypes(this.hit, match.groups.type)[0];
      return type && !primaryTypes.includes(type) && (/^\d+(?:d\d+)?$/).test(roll) ? `${roll}[${type}]` : roll;
    });
    return [...terms, ...dice].filter((term) => term !== "").join(" + ");
  }

}
