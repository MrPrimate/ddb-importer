import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastCharges } from "./_ItemActivities";

/**
 * Wand of Binding: Hold Monster for 5 charges and Hold Person for 2, at DC 17, as its table prints
 * them; DDB's 2024 item spells swap the two costs. The 2014 wand's Assisted Escape spends a charge
 * for advantage on a save against being paralyzed or restrained (a reaction), or on a check to
 * escape a grapple.
 */
export default class WandOfBinding extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.is2014) return [];
    return [
      itemFeature("Assisted Escape", {
        activationType: "reaction",
        charges: "1",
        condition: "While holding the wand: advantage on a saving throw you make to avoid being paralyzed or restrained",
      }),
      itemFeature("Assisted Escape: Grapple", {
        charges: "1",
        condition: "While holding the wand: advantage on a check you make to escape a grapple",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [
      { spell: "Hold Monster", charges: 5, dc: 17 },
      { spell: "Hold Person", charges: 2, dc: 17 },
    ]);
  }

}
