import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { spellbookStudy } from "./_SpellbookStudy";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Crystalline Chronicle (Tasha's Cauldron of Everything), one of the book's wizard spellbooks: 3
 * charges regaining 1d3 at dawn, spent to swap a prepared wizard spell for one in the crystal
 * (Study) or to cast a wizard spell without verbal, somatic or material components up to 100 gp.
 * The three cantrips it teaches stay in the description.
 */
export default class CrystallineChronicle extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Componentless Casting",
      activationType: "special",
      activationCondition: "When you cast a wizard spell: cast it without verbal, somatic, or material components of up to 100 gp value",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [spellbookStudy()];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
