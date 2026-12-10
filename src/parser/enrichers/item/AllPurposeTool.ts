import DDBEnricherData from "../data/DDBEnricherData";
import ManifoldTool from "./ManifoldTool";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * All-Purpose Tool (Tasha's Cauldron of Everything), the root and its +1, +2 and +3 records: a
 * screwdriver that an action turns into any artisan's tool, with which you are proficient in every
 * form, built as the Manifold Tool is (the official item is a proficient artisan's tool with a tool
 * check). The +1 to +3 records keep DDB's spell attack and save DC bonus effect, which applies to
 * every spell, not only artificer spells. Channel Creative Forces picks a cantrip to cast for 8 hours,
 * once per dawn: DDB ships no uses, so the enricher sets the pool. The cantrip is added by hand.
 */
export default class AllPurposeTool extends ManifoldTool {

  static CHANNEL = "Channel Creative Forces";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.transform,
      itemActivity(AllPurposeTool.CHANNEL, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        activationCondition: "Focus on the tool: choose a cantrip you don't know from any class list. You can cast it for 8 hours, as an artificer cantrip",
        addItemConsume: true,
        data: {
          duration: activityDuration({ units: "hour", value: "8" }),
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    const base = super.override;
    return {
      ...base,
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
    };
  }

}
