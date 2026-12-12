import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Dead Ringer (The Griffon's Saddlebag: Book One): when you drop to 0 HP or fail a Death Saving Throw
 * while wearing the mask, the three nearest enemies within 30 feet make a DC 15 Wisdom save or take
 * 2d12 necrotic; one missing no hit points or Deafened succeeds automatically (Toll, spending nothing,
 * as it tolls again on each failed death save). Once you are healed or stabilized after dropping to
 * 0 HP it waits for the next dusk (Fall Silent, spending DDB's dusk use).
 */
export default class DeadRinger extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Toll",
      activationType: "special",
      activationCondition: "You drop to 0 Hit Points or fail a Death Saving Throw while wearing the mask. A target missing no Hit Points, or Deafened, succeeds automatically. Not while the mask is silent (Fall Silent spent)",
      noConsumeTargets: true,
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: feetRange("30"),
        target: targetPatch({
          type: "enemy",
          count: "3",
          choice: false,
          special: "The three enemies nearest to you",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
        damage: damagePatch({ onSave: "none" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemFeature("Fall Silent", {
      charges: "1",
      condition: "You are healed or stabilized after dropping to 0 Hit Points: the mask can't toll again until the next dusk",
    })];
  }

}
