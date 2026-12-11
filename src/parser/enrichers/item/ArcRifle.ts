import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { activityTemplate, selfRange } from "../data/ActivityShapes";

/**
 * Arc Rifle, in the Player Pack (150, 2014 rules) and the Campaign Guide (208, 2024 rules): 4 charges
 * regaining 1d4 at dawn. Lightning Torrent spends a charge for a 60-foot line, 5 feet wide, a Dexterity
 * save for half: DC your proficiency bonus plus your Dexterity modifier and 6d6 lightning in the Player
 * Pack, DC 15 and 4d6 in the Campaign Guide. The parse built damage with no save, so it is replaced.
 * Spending the last charge calls for a d20, and a 1 makes the rifle useless.
 */
export default class ArcRifle extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Lightning Torrent", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: this.is2014 ? "@prof + @abilities.dex.mod" : "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: this.is2014 ? 6 : 4, denomination: 6, types: ["lightning"] })],
        onSave: "half",
        activationType: "action",
        condition: "Each creature the lightning passes through",
        template: activityTemplate({ type: "line", size: "60", width: "5" }),
        range: selfRange(),
        charges: "1",
      }),
      lastChargeCheck(),
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "4", [{ period: "dawn", type: "formula", formula: "1d4" }]);
  }

}
