import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";
import { activityDuration, activityRoll, feetRange, limitedUses, targetPatch } from "../data/ActivityShapes";

/**
 * Magen Handbell (Netheril's Fall): a Magic action summons the book's Terran Magen in a space within
 * 30 feet for 1 hour (the parse used the 30 feet as an area around you and "its turn" as the
 * duration), and the bell can't be rung again for 1d6 days: DDB's item use on live records, else its
 * own, with no recovery (restored by hand) and the days rolled. A berserk magen is brought back under
 * control with an Influence action and a DC 15 Charisma (Persuasion) check. The magen is the book's
 * stat block, placed by hand.
 */
export default class MagenHandbell extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    // live records carry DDB's one use with no recovery, which the summon spends; the munched
    // record has none, so the summon gets its own
    const itemUses = Boolean(foundry.utils.getProperty(this.data, "system.uses.max"));
    return {
      name: "Summon Terran Magen",
      activationType: "action",
      noConsumeTargets: true,
      addItemConsume: itemUses,
      itemConsumeValue: "1",
      addActivityConsume: !itemUses,
      noTemplate: true,
      data: {
        range: feetRange("30"),
        target: targetPatch({ type: "space", count: "1", choice: false, special: "", override: true }),
        duration: activityDuration({ units: "hour", value: "1", special: "Or until it dies or you dismiss it as a Bonus Action" }),
        // not again for 1d6 days: restored by hand
        ...(itemUses ? {} : { uses: limitedUses({ max: "1" }) }),
        roll: activityRoll({ formula: "1d6", name: "Days Until the Bell Can Ring Again" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Regain Control", {
        ability: "cha",
        skill: "per",
        dc: "15",
        condition: "Influence action while holding the handbell: a berserk magen obeys you again",
        self: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      // the bell's days-long wait survives a re-import, on the item's use or its own
      retainUseSpent: true,
      retainActivityUseSpent: true,
    };
  }

}
