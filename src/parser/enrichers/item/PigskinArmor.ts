import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Pigskin Armor (Grim Hollow Campaign Guide): hide-like armor that counts as Light rather than Medium
 * armor, and when a Critical Hit is scored on you, a d20 roll of 17-20 turns it into a normal hit.
 */
export default class PigskinArmor extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Supple Hide", {
        condition: "When a Critical Hit is scored on you: on a 17-20 it is treated as a normal hit instead",
        roll: activityRoll({ formula: "1d20", name: "Critical Hit Check" }),
      }),
    ];
  }

  // light armor adds the full Dexterity modifier, where DDB's medium armor caps it at 2
  override async cleanup(): Promise<void> {
    foundry.utils.setProperty(this.data, "system.type.value", "light");
    foundry.utils.setProperty(this.data, "system.armor.dex", null);
  }

}
