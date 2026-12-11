import DDBEnricherData from "../data/DDBEnricherData";
import { ACTOR_PROF_ATTACK_BONUS } from "./_ItemActivities";
import { activityCheck, attackPatch, limitedUses } from "../data/ActivityShapes";

export default class IronBandsOfBinding extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        attack: attackPatch({
          ability: "dex",
          bonus: ACTOR_PROF_ATTACK_BONUS,
          type: "ranged",
          classification: "weapon",
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        spent: null,
        period: "day",
        autoDestroy: false,
      }),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Escape Check",
          type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        },
        build: {
          generateTarget: false,
          generateRange: false,
          generateCheck: true,
          checkOverride: activityCheck({
            ability: "str",
            dc: "20",
          }),
        },
        overrides: {
          addItemConsume: true,
        },
      },
    ];
  }
}
