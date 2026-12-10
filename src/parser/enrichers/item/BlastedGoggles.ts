import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Blasted Goggles (The Book of Many Things): 3 charges, regaining 1d3 at dawn (the parse regained
 * all); Fiery Beam, an action for a charge: the parsed DC 15 Dexterity save against 3d6 fire on a
 * creature within 120 feet. Curse: when the target rolls a 20 on that save, you are blinded for 24
 * hours (Flash, an effect on you).
 */
export default class BlastedGoggles extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Fiery Beam",
      activationCondition: "A creature you can see within 120 feet; if it rolls a 20 on the save, use Flash",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "120", units: "ft", special: "", override: true },
        duration: instantDuration(),
        damage: { onSave: "none" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Flash", {
        condition: "Cursed: when the beam's target rolls a 20 on its save, you are blinded for 24 hours",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Blasted Goggles: Blinded",
      activityMatch: "Flash",
      statuses: ["Blinded"],
      options: { transfer: false, durationSeconds: 86400, description: "Blinded for 24 hours by the goggles' flash." },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
