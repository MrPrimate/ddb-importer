import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { attackPatch, bonusActivation, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB rolled the claw as the cast. The cast surrounds the caster with the form: AC at least 20, a
 * 40-foot swimming speed and 30 feet of blindsight. The claw is a slot-free bonus action melee
 * attack using the spell attack bonus. The shell's damage threshold of 15 has no actor field, so
 * it is in the description.
 */
export default class CrustaceanForm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        range: rangePatch({ units: "self", override: true }),
        target: targetPatch({ type: "self", override: true }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Claw Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: bonusActivation("While in the crustacean form"),
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "5", override: true }),
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "bludgeoning", scalingMode: "none", scalingNumber: null }),
          ],
        },
        // spell activities ignore attackOverride, so the attack block is set as data
        overrides: { data: { attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "weapon" }) } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Crustacean Form",
        activityMatch: "Cast",
        options: {
          description: "An ethereal crustacean form surrounds you: your AC is at least 20, you have a 40-foot swimming speed and 30 feet of blindsight, and you can make a claw attack as a bonus action. The shell has a damage threshold of 15: damage below 15 is superficial and doesn't reduce your hit points.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("20", 100, "system.attributes.ac.min"),
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "system.attributes.movement.speeds.swim"),
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.senses.ranges.blindsight"),
          ...DDBEnricherData.ChangeHelper.detectionModeChanges("blindsight", 30),
        ],
      },
    ];
  }

}
