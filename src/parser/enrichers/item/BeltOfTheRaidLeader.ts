import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Belt of the Raid Leader (The Griffon's Saddlebag: Book One): once per dawn (DDB's use), a Magic
 * action war cry inspires you and up to five allies of your choice within 60 feet that can hear you,
 * giving Advantage on attack rolls until the start of your next turn (War Cry, its effect expiring at
 * the start of your turn); you can then make one attack with a weapon or Unarmed Strike as a Bonus
 * Action (its condition).
 */
export default class BeltOfTheRaidLeader extends DDBEnricherData {

  static CRY = "War Cry";

  override get activity(): IDDBActivityData {
    return {
      name: BeltOfTheRaidLeader.CRY,
      activationType: "action",
      activationCondition: "While wearing the belt: you and up to five allies of your choice within 60 feet that can hear you are inspired. You can also make one attack with a weapon or an Unarmed Strike as a Bonus Action",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: { override: true, value: "60", units: "ft", special: "" },
        target: { override: true, affects: { type: "ally", count: "6", choice: true, special: "You and up to five allies who can hear you" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        duration: specialDuration("Until the start of your next turn"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Belt of the Raid Leader: Inspired",
      activityMatch: BeltOfTheRaidLeader.CRY,
      changes: [DDBEnricherData.ChangeHelper.advantageAttackChange()],
      options: {
        transfer: false,
        expiry: "sourceStart",
        description: "Inspired by a war cry: Advantage on attack rolls until the start of the belt wearer's next turn.",
      },
    }];
  }

}
