import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Matron's Mug (The Griffon's Saddlebag: Book Two): once per dawn an action fills it with a drink
 * whose vigor builds over 1 minute (Fill the Mug). At the end of that minute you can recover one
 * expended spell slot by spending Hit Dice equal to its level, 5th level at most: one activity
 * restoring the slot and spending the Hit Dice, both scaled by the slot level picked.
 */
export default class MatronsMug extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const recover = itemFeature("Recover a Spell Slot", {
      condition: "At the end of the minute after drinking from the mug: recover an expended spell slot by spending Hit Dice equal to its level, 5th level at most. Pick a level with an expended slot (dnd5e does not stop a full level going over its maximum); Pact Magic slots are restored by hand",
    });
    foundry.utils.mergeObject(recover.overrides as object, {
      noConsumeTargets: false,
      additionalConsumptionTargets: [
        { type: "spellSlots", target: "1", value: "-1", scaling: { mode: "level", formula: "" } },
        { type: "hitDice", target: "smallest", value: "1", scaling: { mode: "amount", formula: "1" } },
      ],
      addConsumptionScalingMax: "5",
    });
    return [
      itemFeature("Fill the Mug", {
        activationType: "action",
        condition: "Speak the command word: the mug fills with a rich, creamy drink. Drinking it builds a rejuvenating vigor over 1 minute",
        period: "dawn",
        duration: activityDuration({ units: "minute", value: "1" }),
      }),
      recover,
    ];
  }

}
