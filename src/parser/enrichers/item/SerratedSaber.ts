import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Serrated Saber (Flee, Mortals!): a bonus action charges it with psychic energy, and the next
 * creature hit with it before the end of the turn has Disadvantage on its next attack roll before
 * the start of your next turn (dnd5e's own roll rule on the target). The parse read that turn onto
 * the attack, which is instant.
 */
export default class SerratedSaber extends DDBEnricherData {

  static CHARGE = "Psychic Charge";

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(SerratedSaber.CHARGE, {
        activationType: "bonus",
        condition: "The next creature you hit with the saber before the end of this turn has Disadvantage on its next attack roll before the start of your next turn",
        targetCreature: true,
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Serrated Saber: Disoriented",
        activityMatch: SerratedSaber.CHARGE,
        daeSpecialDurations: ["1Attack"],
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Disadvantage on your next attack roll before the start of the saber wielder's next turn. Without midi-qol, remove it after that attack roll.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack"),
        ],
      },
    ];
  }

}
