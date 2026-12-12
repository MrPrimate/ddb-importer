import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * A hit whose damage type follows the monster's form: the 2014 yochlol's "Hit: 5 (1d6 + 2)
 * bludgeoning (piercing in spider form) damage plus 21 (6d6) poison damage". The parser's damage
 * pattern needs the type right before "damage", so it drops that first token and makes the poison
 * the weapon's base. The base becomes the form-typed dice, offering both types for the roll, and the
 * damage after it stays the activity's extra parts.
 */
export default class FormDamageType extends _MonsterFeatureSupport {

  static MATCH = /\b\d+ \((\d+)d(\d+)(?: [+-] \d+)?\) (\w+) \((\w+) in [\w ]+ form\) damage\b/i;

  /** The form-typed dice and where their clause ends in the text. */
  get formDamage(): { number: number; denomination: number; types: string[]; end: number } | null {
    const match = FormDamageType.MATCH.exec(this.text);
    if (!match) return null;
    const known = DDBEnricherData.allDamageTypes();
    const types = [match[3], match[4]].map((type) => type.toLowerCase());
    if (!types.every((type) => known.includes(type))) return null;
    return {
      number: Number(match[1]),
      denomination: Number(match[2]),
      types,
      end: match.index + match[0].length,
    };
  }

  override get activity(): IDDBActivityData | null {
    const form = this.formDamage;
    if (!form) return null;
    return {
      data: {
        damage: damagePatch({
          includeBase: true,
          parts: this.damageTokens(this.text.slice(form.end)).map((token) => token.part),
        }),
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    const form = this.formDamage;
    if (!form) return null;
    return {
      data: {
        "system.damage.base": _MonsterFeatureSupport.basicDamagePart({
          number: form.number,
          denomination: form.denomination,
          types: form.types,
          scalingMode: "none",
          scalingNumber: null,
        }),
      },
    };
  }

}
