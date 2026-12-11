import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Salubrious Armor (D&D Beyond Drops), every armor record: +1 AC (DDB's magical bonus), rising to +2
 * until the end of your next turn whenever you regain Hit Points: a Reddish Tint utility applying
 * the extra +1 for that turn. The unmunched root carries no armor and is left as parsed.
 */
export default class SalubriousArmor extends DDBEnricherData {

  static TINT = "Reddish Tint";

  get isArmor(): boolean {
    return foundry.utils.getProperty(this.ddbParser, "ddbDefinition.filterType") === "Armor"
      && Boolean(foundry.utils.getProperty(this.data, "system.armor.value"));
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isArmor) return [];
    return [
      itemFeature(SalubriousArmor.TINT, {
        condition: "Whenever you regain Hit Points",
        duration: activityDuration({ units: "turn", value: "1", special: "Until the end of your next turn" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isArmor) return [];
    return [
      {
        name: "Salubrious Armor: Reddish Tint",
        activityMatch: SalubriousArmor.TINT,
        options: { transfer: false, expiry: "targetEnd", description: "The armor's bonus to Armor Class is +2 until the end of your next turn." },
        changes: [DDBEnricherData.ChangeHelper.addChange("1", 20, "system.attributes.ac.bonus")],
      },
    ];
  }

}
