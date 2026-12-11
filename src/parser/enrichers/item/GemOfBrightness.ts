import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The gem's 50 charges are the item uses. First Command Word is a free self utility applying Gem
 * Light (30 ft bright, 60 ft dim) until removed by hand. The second word is a one-charge DC 15
 * Constitution save against one creature within 60 ft and the third a five-charge save in a 30 ft
 * cone, each applying Blinded for 1 minute; the repeat save at each turn end is left to the table.
 * Extinguish Light is a reminder utility. The parser's automatic extra activities and DDB modifier
 * effects are cleared because every mode is authored here.
 */
export default class GemOfBrightness extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "First Command Word",
      activationType: "action",
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      activationCondition:
        "Bright light 30 feet, dim light another 30 feet; remove the Gem Light effect when using another function or the extinguish command",
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "50");
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const save = { ability: ["con"], dc: { calculation: "", formula: "15" } };
    return [
      itemActivity("Second Command Word", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        addItemConsume: true,
        noeffect: false,
        targetType: "creature",
        targetCount: "1",
        rangeType: "ft",
        rangeValue: 60,
        overrideRange: true,
        activationCondition: "Target repeats the save at each turn end, ending Blindness on success",
        data: { save },
      }),
      itemActivity("Third Command Word", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        addItemConsume: true,
        itemConsumeValue: "5",
        noeffect: false,
        noTemplate: false,
        overrideTarget: true,
        activationCondition: "Targets repeat the save at each turn end, ending Blindness on success",
        data: {
          save,
          target: targetPatch({ type: "creature", count: "", template: templatePatch({ type: "cone", size: "30", units: "ft" }) }),
        },
      }),
      itemActivity("Extinguish Light", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "bonus",
        activationCondition: "Remove the Gem Light effect",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Gem Light",
        activityMatch: "First Command Word",
        options: { transfer: false, durationSeconds: null },
        tokenChanges: [
          DDBEnricherData.ChangeHelper.upgradeChange(30, 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange(60, 20, "token.light.dim"),
        ],
      },
      {
        name: "Beam Blindness",
        statuses: ["Blinded"],
        options: { transfer: false, expiry: null, durationSeconds: 60 },
        activityMatch: "Second Command Word",
      },
      {
        name: "Flare Blindness",
        statuses: ["Blinded"],
        options: { transfer: false, expiry: null, durationSeconds: 60 },
        activityMatch: "Third Command Word",
      },
    ];
  }

}
