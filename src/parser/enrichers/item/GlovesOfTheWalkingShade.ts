import { itemFeature } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Gloves of the Walking Shade (Book of Ebon Tides): necrotic resistance (DDB's modifier). During a
 * short rest you can spend one Hit Die to remove a level of exhaustion instead of regaining hit points
 * (the activity spends the die; remove the level by hand). Once per nightfall, an action makes you a
 * living shadow, able to pass through 1-inch gaps and to Hide as a bonus action in dim light or
 * darkness.
 */
export default class GlovesOfTheWalkingShade extends DDBEnricherData {

  static SHADOW = "Living Shadow";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shed = itemFeature("Shed Exhaustion", {
      activationType: "shortRest",
      condition: "Spend one Hit Die to remove one level of exhaustion instead of regaining hit points",
    });
    shed.overrides = {
      ...shed.overrides,
      additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "1", scaling: { mode: "", formula: "" } }],
    };
    return [
      itemFeature(GlovesOfTheWalkingShade.SHADOW, {
        activationType: "action",
        condition: "Move through a space as narrow as 1 inch without squeezing, and take the Hide action as a bonus action in dim light or darkness",
        period: "dusk",
        duration: specialDuration("Until you end it"),
        effects: true,
      }),
      shed,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Gloves of the Walking Shade: Living Shadow",
        activityMatch: GlovesOfTheWalkingShade.SHADOW,
        options: {
          transfer: false,
          description: "You are a living shadow: you can move through a space as narrow as 1 inch wide without squeezing, and take the Hide action as a bonus action while in dim light or darkness.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
