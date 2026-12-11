import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, setItemCastCharges } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Arcanist's Scribing Wand (The Griffon's Saddlebag: Book Two): 7 charges, regaining 1d6 + 1 at
 * dawn. A charge casts comprehend languages (written only) or illusory script (the item-spell casts,
 * where built); 2 charges write up to 10 words in the sky (Cloudscript, concentration up to 1 hour).
 * Spending the last charge risks the wand on a d20. Halved gold to copy spells is by hand.
 */
export default class ArcanistsScribingWand extends DDBEnricherData {

  static CASTS = [
    { spell: "Comprehend Languages", charges: 1 },
    { spell: "Illusory Script", charges: 1 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Cloudscript", {
        activationType: "action",
        charges: "2",
        condition: "Up to 10 words of cloud or smoke appear in the sky; a wind of 10 miles per hour or more disperses them",
        duration: activityDuration({ units: "hour", value: "1", concentration: true }),
      }),
      lastChargeCheck(),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, ArcanistsScribingWand.CASTS);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
