import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Damage whose type the monster picks from a list ("takes 43 (8d8 + 7) damage of a type of the
 * giant's choosing: cold, lightning, or thunder", "an extra 7 (2d6) damage of a type determined by
 * the goliath's giant community: cold (frost giant), fire (fire giant), ..."). The parser finds no
 * type before "damage", so the roll gets the listed types to pick from when it is made.
 */
export default class ChosenDamageType extends _MonsterFeatureSupport {

  get chosenPart(): I5eDamagePart | null {
    const match = (/\b\d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) damage of a type (?:of [^:.]+?'s choosing|determined by [^:.]+?):\s*([^.]+)\./i).exec(this.text);
    if (!match) return null;
    const types = DDBEnricherData.allDamageTypes().filter((type) => new RegExp(`\\b${type}\\b`, "i").test(match[2]));
    if (types.length === 0) return null;
    return { ...this.damage(match[1], types[0]), types };
  }

  override get activity(): IDDBActivityData | null {
    const part = this.chosenPart;
    return part ? { primaryOnly: true, removeDamageParts: true, damageParts: [part] } : null;
  }

}
