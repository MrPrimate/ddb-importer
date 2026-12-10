import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Tome of the Ethereal (Flee, Mortals!): 3 charges regaining all at dusk (DDB's). When a creature
 * you can see within 60 feet targets you with a power, spell or attack, your reaction and a charge
 * either slip you into the Ethereal Plane until the start of your next turn or teleport you up to
 * 60 feet. Seeing into the Ethereal Plane out to 120 feet stays in the description.
 */
export default class TomeOfTheEthereal extends DDBEnricherData {

  static TRIGGER = "When a creature you can see within 60 feet targets you with a power, a spell or an attack while you aren't on the Ethereal Plane";

  override get activity(): IDDBActivityData {
    return {
      name: "Slip into the Ethereal",
      activationType: "reaction",
      activationCondition: `${TomeOfTheEthereal.TRIGGER}: you return to the space you left, or the nearest unoccupied one, at the start of your next turn`,
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        duration: specialDuration("Until the start of your next turn"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tome of the Ethereal: Ethereal",
        activityMatch: "Slip into the Ethereal",
        statuses: ["Ethereal"],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "You are on the Ethereal Plane until the start of your next turn, when you return to the space you left or the nearest unoccupied one.",
        },
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Teleport Away", {
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activationType: "reaction",
        condition: `${TomeOfTheEthereal.TRIGGER}: teleport to an unoccupied space you can see`,
        charges: "1",
        range: { value: "60", units: "ft" },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dusk", type: "recoverAll" }]);
  }

}
