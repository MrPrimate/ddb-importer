import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature } from "./_ItemActivities";

/**
 * Glimmering Moonbow (The Book of Many Things), the root and its two bows (the hint): +1 and 1d6
 * radiant on a ranged hit (DDB's). As a bonus action for the bow's use per dawn you become
 * semi-incorporeal until the start of your next turn: resistance to bludgeoning, piercing and slashing
 * damage. DDB's modifiers gave that resistance always; it is the activity's effect instead.
 */
export default class GlimmeringMoonbow extends DDBEnricherData {

  static STATE = "Semi-Incorporeal";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the ammunition-typed root has no item uses to spend
    if (this.data.type !== "weapon") return [];
    return [
      itemFeature(GlimmeringMoonbow.STATE, {
        activationType: "bonus",
        condition: "While wielding the bow: until the start of your next turn",
        charges: "1",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.data.type !== "weapon") return [];
    return [{
      name: "Glimmering Moonbow: Semi-Incorporeal",
      activityMatch: GlimmeringMoonbow.STATE,
      changes: ["bludgeoning", "piercing", "slashing"].map((type) => DDBEnricherData.ChangeHelper.unsignedAddChange(type, 20, "system.traits.dr.value")),
      options: {
        transfer: false,
        expiry: "sourceStart",
        description: "Semi-incorporeal: resistance to bludgeoning, piercing and slashing damage until the start of your next turn.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.traits.dr.value"]),
    };
  }

}
