import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * A flame tongue's fire dice apply only while the blade is ablaze (a bonus action lights it): the
 * plain attack rolls the weapon's own damage, and an "Ablaze" copy adds the fire dice.
 */
export default class FlameTongueGreatsword extends _MonsterFeatureSupport {

  get fire(): I5eDamagePart | null {
    const match = (/\bWhile the sword is ablaze, it deals an extra (\d+ \(\d+d\d+\)) fire damage on a hit\b/i).exec(this.text);
    if (!match) return null;
    const [token] = this.damageTokens(`${match[1]} fire damage`);
    return token?.part ?? null;
  }

  override get activity(): IDDBActivityData | null {
    return this.fire ? { removeDamageParts: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const fire = this.fire;
    if (!fire) return [];
    return [{
      duplicate: true,
      overrides: {
        name: "Ablaze",
        activationCondition: "While the sword is ablaze",
        data: { damage: damagePatch({ includeBase: true, parts: [fire] }) },
      },
    }];
  }

}
