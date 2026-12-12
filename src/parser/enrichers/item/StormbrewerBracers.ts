import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityRoll, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Stormbrewer Bracers (The Griffon's Saddlebag: Book Two): when you roll initiative they start to
 * gather storm clouds, holding up to 5 charges that are lost after 1 minute (an empty pool, emptied on
 * a rest; after the minute by hand). A melee weapon hit on a hostile creature adds a charge (Gather
 * Charge); a hit with all 5 spends them in a burst, 1d8 lightning to the target and up to 2 other
 * creatures of your choice you can see within 10 feet (Lightning Burst). Your reaction to lightning
 * damage reduces it by 1d8 + 4 and adds a charge (Absorb Lightning).
 */
export default class StormbrewerBracers extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Lightning Burst",
      activationType: "special",
      activationCondition: "The bracers have 5 charges when you hit a hostile creature with a melee weapon attack: the target and up to 2 other creatures of your choice you can see within 10 feet of you",
      addItemConsume: true,
      itemConsumeValue: "5",
      targetType: "creature",
      targetCount: "3",
      noTemplate: true,
      data: {
        range: feetRange("10"),
        duration: instantDuration(),
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["lightning"] })] }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Gather Charge", {
        activationType: "special",
        condition: "You hit a hostile creature with a melee weapon attack while wearing the bracers, with fewer than 5 charges",
        charges: "-1",
      }),
      itemFeature("Absorb Lightning", {
        activationType: "reaction",
        condition: "You take lightning damage while wearing the bracers: reduce it, and the bracers gain a charge",
        charges: "-1",
        roll: activityRoll({ formula: "1d8 + 4", name: "Damage Reduction" }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // the charges build up in a fight and are gone a minute later, so every copy starts empty;
    // a re-import keeps the Foundry count through retainUseSpent
    const uses = itemUses(this, "5", [{ period: "sr", type: "loseAll" }]);
    if (uses.uses) uses.uses.spent = 5;
    return uses;
  }

}
