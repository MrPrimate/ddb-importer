import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Cape of Enlargement (Phandelver and Below: The Shattered Obelisk): 3 charges (1d3 at dawn, DDB's),
 * kept spent across a re-import. A bonus action and 1 charge enlarges you for 10 minutes (or until
 * you dismiss it with another bonus action): one size larger, Advantage on Strength checks and saves,
 * and your proficiency bonus added to the damage of weapon and unarmed strike hits.
 */
export default class CapeOfEnlargement extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Enlarge",
      activationType: "bonus",
      activationCondition: "If there isn't room, you become the largest size the space allows",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "10" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Cape of Enlargement: Enlarged",
      changes: [
        helper.addChange("1", 20, "system.traits.size"),
        helper.advantageAbilityCheckChange("str"),
        helper.advantageAbilitySaveChange("str"),
        helper.unsignedAddChange("@prof", 20, "system.rolls.damage.mwak.bonus"),
        helper.unsignedAddChange("@prof", 20, "system.rolls.damage.rwak.bonus"),
      ],
      options: {
        transfer: false,
        durationSeconds: 600,
        description: "One size larger, Advantage on Strength checks and saving throws, and your proficiency bonus added to the damage of weapon and unarmed strike hits. Dismiss it as a bonus action.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
