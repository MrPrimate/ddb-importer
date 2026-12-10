import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Horn of Battle's Call (Northlands Worldbook), once per dawn: up to five allies within 120 feet who
 * can hear you have Advantage on melee weapon attacks until the start of your next turn, gain 10
 * Temporary Hit Points (Rallying Vigor, a heal of the same targets), and stop being Frightened, which
 * is removed by hand.
 */
export default class HornOfBattlesCall extends DDBEnricherData {

  static CALL = "Battle's Call";

  override get activity(): IDDBActivityData {
    return {
      name: HornOfBattlesCall.CALL,
      activationType: "action",
      overrideActivation: true,
      targetType: "ally",
      targetCount: "5",
      overrideTarget: true,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 120,
      overrideRange: true,
      data: { duration: activityDuration({ units: "round", value: "1", special: "Until the start of your next turn" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Rallying Vigor", DDBEnricherData.basicDamagePart({ customFormula: "10", types: ["temphp"] }), {
        condition: "Part of Battle's Call: each of the up to five allies gains 10 Temporary Hit Points",
        targetCount: "5",
        range: { value: "120", units: "ft" },
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Battle's Call",
      activityMatch: HornOfBattlesCall.CALL,
      changes: [DDBEnricherData.ChangeHelper.advantageAttackChange("mwak")],
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "sourceStart",
        description: "Advantage on melee weapon attacks until the start of the horn blower's next turn. The Frightened condition ends on you.",
      },
    }];
  }

}
