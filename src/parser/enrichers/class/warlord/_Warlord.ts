import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import DDBDataUtils from "../../../lib/DDBDataUtils";
import { castSpellPatch, classLevelVisibility, itemUsesTarget } from "../../data/ActivityShapes";

/**
 * Shared helpers for Warlord (KibblesTasty) features: the Leadership Dice pool, its die size (DDB's
 * scale) and per-turn spending limit (a hand-built scale, see DDBClass.SPECIAL_ADVANCEMENTS), the
 * Presence save DC and level gating.
 *
 * The leading underscore keeps this out of the name lookup - pascalCase of a DDB feature name
 * can never start with one - while still being exported by the generated barrel.
 */
export default class _Warlord extends DDBEnricherData {

  /** Identifier of the Leadership Dice feature that holds the pool. */
  static POOL = "leadership-dice";

  /**
   * One Leadership Die, e.g. "1d8". The scale itself is the whole pool (DDB's "20d12" at level 20),
   * so a single die is built from its faces.
   */
  static DIE = "1d@scale.warlord.leadership-dice.faces";

  /** Faces of a Leadership Die. */
  static FACES = "@scale.warlord.leadership-dice.faces";

  /** How many Leadership Dice can be spent in one turn: 1, rising to 4 at warlord level 17. */
  static LIMIT = "@scale.warlord.leadership-limit";

  static WARLORD_LEVEL = "@classes.warlord.levels";

  /**
   * The Presence save DC: 8 + proficiency bonus + Charisma modifier, as save builder fields. The
   * empty `dc` clears any fixed formula the parser read.
   */
  static CHA_DC = { calculation: "cha", dc: "" };

  /** The dice rolled for the Leadership Dice spent on a use (the activity's scaling value). */
  static spentDice(count = "@scaling"): string {
    return `(${count})d${_Warlord.FACES}`;
  }

  /**
   * Consumption that spends Leadership Dice from the pool. With `scaling`, the use dialog asks how
   * many to spend, up to the per-turn limit (or `max`).
   */
  static spendDice({ value = 1, scaling = false, max = _Warlord.LIMIT }: {
    value?: number | string;
    scaling?: boolean;
    max?: string;
  } = {}): Partial<IDDBActivityData> {
    return {
      noConsumeTargets: true,
      additionalConsumptionTargets: [_Warlord.diceTarget({ value, scaling })],
      ...(scaling ? { addConsumptionScalingMax: max } : {}),
    };
  }

  /** A consumption target spending Leadership Dice, for build blocks of additional activities. */
  static diceTarget({ value = 1, scaling = false }: { value?: number | string; scaling?: boolean } = {}): I5eConsumptionTarget {
    return itemUsesTarget(`${value}`, _Warlord.POOL, { scalingMode: scaling ? "amount" : "" });
  }

  /**
   * Whether the importing character has another Warlord feature that changes this one. Always false
   * when munching: the mule is a level 20 character of one Presence, and the compendium copy is
   * shared by every Warlord, so it keeps the base values.
   */
  hasWarlordFeature(featureName: string): boolean {
    if (this.ddbParser?.isMuncher) return false;
    return this.hasClassFeature({ featureName });
  }

  /** The importing character's Warlord level, or null when munching. */
  get warlordLevel(): number | null {
    if (this.ddbParser?.isMuncher) return null;
    const classes = this.ddbParser?.ddbData?.character?.classes ?? [];
    const warlord = classes.find((klass) => klass.definition?.name === "Warlord");
    return warlord?.level ?? null;
  }

  /** The importing character's Charisma modifier, or null when munching. */
  get charismaModifier(): number | null {
    if (this.ddbParser?.isMuncher) return null;
    const rawCharacter = this.ddbParser?.rawCharacter;
    if (rawCharacter?.type !== "character") return null;
    const score = foundry.utils.getProperty(rawCharacter, "system.abilities.cha.value") as number | undefined;
    return typeof score === "number" ? Math.floor((score - 10) / 2) : null;
  }

  /** Activity visibility from a warlord level, for options gated on the per-turn limit. */
  static levelVisibility(min: number): { visibility: I5eActivityVisibility } {
    return {
      visibility: classLevelVisibility("warlord", min),
    };
  }

  /**
   * The Presence feature named in a DDB action copy's parentheses: DDB ships a copy of Rallying
   * Mark, Urgent Orders and Helpful Word on each feature that changes them ("Rallying Mark
   * (Charismatic Leadership)"). Empty for the base action.
   */
  get variant(): string {
    const name = utils.nameString(this.data?.name ?? this.ddbParser?.originalName ?? "");
    return (/\(([^)]+)\)\s*$/).exec(name)?.[1]?.trim() ?? "";
  }

  /** Booming Shout (Chieftain 15) doubles the range of DDB's copies of the Leadership Dice options. */
  rangeFor(base: number): number {
    return this.variant === "Booming Shout" ? base * 2 : base;
  }

  /**
   * Bonus Action, or an action for Tactical Flexibility (Tactician 3). DDB ships some copies twice,
   * once per activation (Advanced Orders, Tactical Strike), so a copy DDB marks as an action keeps it.
   */
  get optionActivation(): TActivationCost {
    if (this.variant === "Tactical Flexibility") return "action";
    const ddbActivation = foundry.utils.getProperty(this.ddbParser?.ddbDefinition ?? {}, "activation.activationType");
    return this.isAction && ddbActivation === 1 ? "action" : "bonus";
  }

  /** Charismatic Leadership (Noble 3) adds the Charisma modifier to the option's roll. */
  get charismaBonus(): string {
    return this.variant === "Charismatic Leadership" ? " + @abilities.cha.mod" : "";
  }

  /**
   * The warlord level at which a number of Leadership Dice can be spent in one turn (the
   * Leadership Dice Limit scale).
   */
  static limitLevel(dice: number): number {
    return { 1: 2, 2: 6, 3: 11, 4: 17 }[dice] ?? 2;
  }

  /**
   * A cast activity for a spell the warlord casts with Leadership Dice instead of a spell slot. The
   * spell is cast at `level`; `dice` Leadership Dice are spent, and the activity stays hidden until
   * the per-turn limit allows that many (unless `overLimit`, as for Supernatural Dread's Fear).
   */
  static castHint(spell: string, { ability, level, dice = 0, noMaterial = false, overLimit = false }: {
    ability: string;
    level: number;
    dice?: number;
    noMaterial?: boolean;
    overLimit?: boolean;
  }): IDDBActivityData {
    const diceLabel = dice === 1 ? "1 Leadership Die" : `${dice} Leadership Dice`;
    return {
      name: dice > 0 ? `${spell} (${diceLabel})` : spell,
      addSpellUuid: spell,
      // the Packleader's Druid picks include 2014-only spells such as Snare
      addSpellUuidAnyRules: true,
      noSpellslot: true,
      ...(dice > 0 ? _Warlord.spendDice({ value: dice }) : {}),
      data: {
        spell: castSpellPatch({
          spellbook: true,
          ability,
          level,
          properties: noMaterial ? ["material"] : undefined,
        }),
        ...(dice > 0 && !overLimit ? _Warlord.levelVisibility(_Warlord.limitLevel(dice)) : {}),
      },
    };
  }

  /**
   * A fixed 16-character activity id for one of several casts of the same spell: generated ids
   * come from the name and collide for names this close ("Command (1 ...)", "Command (2 ...)").
   */
  static castId(spell: string, dice: number): string {
    return `${`wl${spell.replace(/[^A-Za-z]/g, "")}xxxxxxxxxxxxxx`.slice(0, 15)}${dice}`;
  }

  /**
   * The leveled spells DDB lists for this feature on the character (the Packleader's chosen Druid
   * spells), by name and level. Empty when munching, where nothing is chosen.
   */
  chosenFeatureSpells(): { name: string; level: number }[] {
    // the mule's picks must not reach the shared compendium copy
    if (this.ddbParser?.isMuncher) return [];
    const featureId = this.ddbParser?.ddbDefinition?.id;
    const ddb = this.ddbParser?.ddbData;
    const spells = ddb?.character?.spells?.class ?? [];
    if (!featureId || !ddb) return [];
    const seen = new Set<string>();
    // resolve the component as CharacterSpellFactory does, so an option or replacement id still
    // matches the feature whose spells FEATURE_SPELLS_IGNORE drops
    return spells
      .filter((spell) => DDBDataUtils.determineActualFeatureId(ddb, spell.componentId) === featureId
        && (spell.definition?.level ?? 0) > 0)
      .map((spell) => ({ name: utils.nameString(spell.definition.name), level: spell.definition.level }))
      .filter((spell) => {
        if (seen.has(spell.name)) return false;
        seen.add(spell.name);
        return true;
      });
  }

  /**
   * Cast activities for a spell cast at a level equal to the Leadership Dice spent, one per number
   * of dice (Divine Right, Words of Conviction, Supernatural Dread).
   */
  static diceCastActivities(spell: string, { ability, dice = [1, 2, 3, 4], noMaterial = false }: {
    ability: string;
    dice?: number[];
    noMaterial?: boolean;
  }): IDDBAdditionalActivity[] {
    return dice.map((count) => ({
      init: {
        name: spell,
        type: _Warlord.ACTIVITY_TYPES.CAST,
        id: _Warlord.castId(spell, count),
      },
      build: {
        generateSpell: true,
        generateConsumption: false,
      },
      overrides: _Warlord.castHint(spell, { ability, level: count, dice: count, noMaterial }),
    }));
  }

}
