import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Bulette Bulwark (The Griffon's Saddlebag: Book Two): a +1 shield (DDB's bonus) with 3 charges,
 * regaining 1d3 at dawn. A bonus action and a charge give tremorsense 30 feet while you concentrate,
 * up to 1 minute or until you drop or stow the shield.
 */
export default class BuletteBulwark extends DDBEnricherData {

  static SENSE = "Sense Tremors";

  override get activity(): IDDBActivityData {
    return {
      name: BuletteBulwark.SENSE,
      activationCondition: "While holding the shield, speak its command word; ends if you drop or stow the shield",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bulette Bulwark: Tremorsense",
        activityMatch: BuletteBulwark.SENSE,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.senses.ranges.tremorsense")],
        options: { transfer: false, durationSeconds: 60, description: "Tremorsense out to a range of 30 feet." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
