import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * "Spell Reflection" is three different reactions under one name:
 * - the redirect ("the spectator can choose another creature (including the spellcaster) it can
 *   see within 30 feet of it. The spell targets the chosen creature instead"): one creature in
 *   range, no area. The parser read the distance as a radius around the monster.
 * - a burst of the triggering spell's damage type ("take 11 (2d10) damage of the type dealt to the
 *   amalgam by the triggering spell"): the roll offers every damage type, as the GM picks it.
 * - anything else (a save or an attack of its own) keeps what the parser built.
 */
export default class SpellReflection extends _MonsterFeatureSupport {

  get redirectRange(): string | null {
    return (/\bchooses? (?:another )?(?:a )?creature\b[^.]*?\bwithin (\d+) feet\b[^.]*?\./i).exec(this.text)?.[1]
      ?? null;
  }

  get triggeringTypeRoll(): { number: number; denomination: number } | null {
    const roll = (/\((\d+)d(\d+)\) damage of the type\b/i).exec(this.text);
    return roll ? { number: Number(roll[1]), denomination: Number(roll[2]) } : null;
  }

  override get activity(): IDDBActivityData | null {
    const range = this.redirectRange;
    if (range && this.parser.isSave !== true && this.parser.isAttack !== true) {
      // "a spell which targets only it and does not have an area of effect" narrows the trigger
      const onlyIt = (/\btargets? only (?:it|the [\w' -]+?) and (?:does not|doesn't) have an area of effect\b/i).test(this.text);
      return {
        activationCondition: onlyIt
          ? "Succeeds on a saving throw against a spell that targets only it and has no area of effect, or a spell attack misses it"
          : "Succeeds on a saving throw against a spell, or a spell attack misses it",
        data: {
          target: {
            override: true,
            affects: { type: "creature", count: "1", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          },
          range: { override: true, value: range, units: "ft", special: "" },
        },
      };
    }
    const roll = this.triggeringTypeRoll;
    if (roll) {
      return {
        removeDamageParts: true,
        damageParts: [
          SpellReflection.basicDamagePart({
            ...roll,
            types: DDBEnricherData.allDamageTypes(),
            scalingMode: "none",
            scalingNumber: null,
          }),
        ],
      };
    }
    return null;
  }

}
