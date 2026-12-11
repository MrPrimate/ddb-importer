import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Armor of Fungal Spores (The Book of Many Things), every armor record (the hint): as a bonus action
 * for the armor's use per dawn, spores fill a 10-foot sphere centred on you (an emanation): the
 * parsed DC 15 Constitution save, the poisoned condition until the end of your next turn
 * (`sourceEnd`; the parse's status effect had no end).
 */
export default class ArmorOfFungalSpores extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Fungal Spores",
      activationType: "bonus",
      activationCondition: "While wearing the armor: each creature in a 10-foot sphere centred on you",
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
        range: selfRange(),
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Fungal Spores: Poisoned",
      activityMatch: "Fungal Spores",
      statuses: ["Poisoned"],
      options: {
        transfer: false,
        expiry: "sourceEnd",
        description: "Poisoned until the end of the armor wearer's next turn.",
      },
    }];
  }

}
