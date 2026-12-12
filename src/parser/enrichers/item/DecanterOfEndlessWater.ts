import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Decanter of Endless Water: the Geyser command word is a 30-foot line with a DC 13 Strength save; splash and fountain are utilities.
 */
export default class DecanterOfEndlessWater extends DDBEnricherData {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Splash",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateUtility: true,
          activationOverride: activityActivation({ type: "action", condition: "Produces 1 gallon of water" }),
          targetOverride: targetPatch({
            type: "object",
            count: "1",
            choice: false,
            special: "",
          }),
        },
        overrides: {
          rangeSelf: true,
          noTemplate: true,
        },
      },
      {
        init: {
          name: "Fountain",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateUtility: true,
          activationOverride: activityActivation({ type: "action", condition: "Produces 5 gallons of water" }),
          targetOverride: targetPatch({
            type: "object",
            count: "1",
            choice: false,
            special: "",
          }),
        },
        overrides: {
          rangeSelf: true,
          noTemplate: true,
        },
      },
      {
        init: {
          name: "Geyser",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateDamage: true,
          saveOverride: activitySave({ ability: ["str"], dc: "13" }),
          activationOverride: activityActivation({
            type: "action",
            condition: "Produces 30 gallons in a 30-foot line",
          }),
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["bludgeoning"] })],
          targetOverride: targetPatch({
            type: "creatureOrObject",
            count: "1",
            choice: false,
            special: "",
            template: templatePatch({ count: "", type: "line", size: "30", width: "1", units: "ft" }),
          }),
        },
        overrides: {
          rangeSelf: true,
          data: { damage: damagePatch({ onSave: "none" }) },
        },
      },
    ];
  }

}
