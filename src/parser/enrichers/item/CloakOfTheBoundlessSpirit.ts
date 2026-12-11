import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { activityRoll, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cloak of the Boundless Spirit (The Griffon's Saddlebag: Book One): 3 charges, all back at dawn
 * (DDB's). A reaction and a charge reduce the damage an ally you can see within 15 feet takes by 2d6
 * (Spirit Ward). An ally within 15 feet rolling a 19 or 20 on a Death Saving Throw regains 1 hit point
 * (by hand, a 19 once per Long Rest), and a reaction and a charge give it 2d6 temporary hit points
 * (Spirit Rally).
 */
export default class CloakOfTheBoundlessSpirit extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Spirit Ward",
      activationType: "reaction",
      activationCondition: "An ally you can see within 15 feet of you takes damage: reduce that damage by the roll",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      data: {
        range: feetRange("15"),
        target: targetPatch({
          type: "ally",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
        roll: activityRoll({ formula: "2d6", name: "Damage Reduced" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const rally = itemHeal("Spirit Rally", DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["temphp"] }), {
      activationType: "reaction",
      condition: "An ally within 15 feet of you rolls a 19 or 20 on the d20 for a Death Saving Throw",
      charges: "1",
      range: feetRange("15"),
    });
    return [rally];
  }

}
