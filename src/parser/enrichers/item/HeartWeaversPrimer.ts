import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { spellbookStudy } from "./_SpellbookStudy";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Heart Weaver's Primer (Tasha's Cauldron of Everything), a wizard spellbook: 3 charges regaining
 * 1d3 at dawn, spent to swap in an enchantment spell (Study) or, when you cast an enchantment spell,
 * to give one target Disadvantage on its first save against it.
 */
export default class HeartWeaversPrimer extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Weave Heart",
      activationType: "special",
      activationCondition: "When you cast an enchantment spell: one target has Disadvantage on the first saving throw it makes against the spell",
      addItemConsume: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "A target of the spell", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [spellbookStudy("enchantment")];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
