import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Vladimir Horngaard's +2 Greatsword: "Against Strahd, Vladimir deals an extra 14 (4d6) slashing
 * damage with the weapon." The parser adds the extra dice to every hit. The attack keeps only its
 * own damage, and a copy of it named for the foe carries the extra dice as well.
 */
export default class Greatsword extends _MonsterFeatureSupport {

  /** The foe the extra dice are dealt against, and those dice. */
  get foeDamage(): { foe: string; part: I5eDamagePart } | null {
    const match = (/\bAgainst ([^,.]+), [^.]*?\bdeals an extra \d+ \((\d+d\d+)\) (\w+) damage\b/i).exec(this.text);
    if (!match) return null;
    const type = match[3].toLowerCase();
    if (!DDBEnricherData.allDamageTypes().includes(type)) return null;
    return { foe: match[1].trim(), part: this.damage(match[2], type) };
  }

  override get activity(): IDDBActivityData | null {
    if (!this.foeDamage) return null;
    return { removeDamageParts: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const foeDamage = this.foeDamage;
    if (!foeDamage) return [];
    return [
      {
        duplicate: true,
        overrides: {
          name: `Against ${foeDamage.foe}`,
          activationCondition: `The target is ${foeDamage.foe}`,
          data: {
            damage: damagePatch({ parts: [foeDamage.part] }),
          },
        },
      },
    ];
  }

}
