import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { durationPatch } from "../../data/ActivityShapes";

/**
 * A concentration aura of wind giving the giant a bonus to AC against ranged weapon attacks. dnd5e
 * has no AC bonus against one kind of attack, so the bonus is an AC5e penalty on ranged weapon
 * attacks against it (as Spiny Shield); the flames it puts out are description.
 */
export default class WindAura extends _MonsterFeatureSupport {

  get bonus(): string | null {
    const match = (/\bgains a \+(\d+) bonus to its AC against ranged weapon attacks\b/i).exec(this.text);
    return match ? match[1] : null;
  }

  override get type(): IDDBActivityType | null {
    return this.bonus ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.bonus) return null;
    return {
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: durationPatch({ units: "perm", value: "", concentration: true }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.bonus;
    if (!bonus) return [];
    return [
      {
        name: "Wind Aura",
        ac5eChanges: [
          _MonsterFeatureSupport.ChangeHelper.ac5eChange(
            `bonus=-${bonus}; actionType.rwak`,
            20,
            "flags.automated-conditions-5e.grants.attack.bonus",
          ),
        ],
        options: {
          description: `+${bonus} AC against ranged weapon attacks while the giant concentrates on the aura; nonmagical open flames within 10 feet of it are extinguished.`,
        },
      },
    ];
  }

}
