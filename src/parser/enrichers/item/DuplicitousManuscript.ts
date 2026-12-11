import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { spellbookStudy } from "./_SpellbookStudy";
import { actionActivation, instantDuration, rangePatch, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Duplicitous Manuscript (Tasha's Cauldron of Everything), a wizard spellbook that reads as romance
 * fiction to anyone else: 3 charges regaining 1d3 at dawn, spent to swap in an illusion spell
 * (Study) or, as a reaction, to impose Disadvantage on a creature's Investigation check or save
 * against an illusion spell you cast. Changing the book's appearance is an action that spends nothing.
 */
export default class DuplicitousManuscript extends DDBEnricherData {

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Deceptive Illusion",
      activationType: "reaction",
      activationCondition: "When a creature you can see makes an Intelligence (Investigation) check to discern the true nature of an illusion spell you cast, or a saving throw against one: it has Disadvantage on the roll",
      addItemConsume: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: specialRange("A creature you can see"),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      spellbookStudy("illusion"),
      {
        init: { name: "Change Appearance", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: actionActivation("Change the book's appearance and alter the plot of its romance"),
          rangeOverride: rangePatch({ units: "self" }),
          targetOverride: targetPatch({ type: "self", count: "", choice: false, template: templatePatch({ type: "" }) }),
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
          data: { duration: instantDuration() },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
