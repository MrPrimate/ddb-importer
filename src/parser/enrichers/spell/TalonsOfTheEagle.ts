import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, attackPatch, rangePatch } from "../data/ActivityShapes";

/**
 * The cast is a self utility with Advantage on Dexterity checks and saves (DDB made the talon
 * damage the cast). As a Magic action the caster moves and makes the slot-free Talon Attack, a
 * melee spell attack for 1d8 plus the spellcasting modifier Slashing, 1d8 more for every two slot
 * levels above 1st (`half` scaling).
 */
export default class TalonsOfTheEagle extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: { sort: 1, target: SELF_TARGET, range: SELF_RANGE },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Talon Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("Magic action: move up to your Speed, then attack"),
        build: {
          generateAttack: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@mod", type: "slashing", scalingMode: "half", scalingNumber: 1 })],
          generateRange: true,
          rangeOverride: rangePatch({ units: "touch", override: true }),
        },
        overrides: {
          data: {
            sort: 2,
            attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "spell" }),
          },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Talons of the Eagle",
        activityMatch: "Cast",
        options: {
          description: "You have Advantage on Dexterity checks and Dexterity saving throws. As a Magic action you can move up to your Speed and make a melee talon attack.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageAbilityCheckChange("dex"),
          DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("dex"),
        ],
      },
    ];
  }

}
