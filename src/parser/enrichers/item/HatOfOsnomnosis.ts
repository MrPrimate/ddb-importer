import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { consumptionPatch, damagePatch } from "../data/ActivityShapes";

/**
 * Hat of Osnomnosis (The Griffon's Saddlebag: Book Two): a sentient hat and arcane focus for wizard
 * spells. An action feeds it a piece of paper, whose information you learn; magical paper is spat
 * back out, and a transcribed spell deals you 1d6 psychic damage per spell level: DDB's damage
 * activity, scaled whole by the spell's level (1 to 9) in the usage dialog.
 */
export default class HatOfOsnomnosis extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Spat-Out Spell",
      activationType: "special",
      activationCondition: "When the hat spits out a piece of paper that contained a spell: you take 1d6 psychic damage per level of the spell (set the scaling to the spell's level)",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["psychic"], scalingMode: "whole", scalingNumber: 1 })],
        }),
        consumption: consumptionPatch({ targets: [], scaling: "9" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Feed Paper", {
        activationType: "action",
        condition: "Feed one piece of paper to the hat, destroying it. While wearing the hat you know any information that was on it as if you had read it; magical paper is spat back out",
      }),
    ];
  }

}
