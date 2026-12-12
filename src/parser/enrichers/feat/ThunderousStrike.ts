import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/** Northlands Blessing of Angrboda and Bergelmir, the "Thunderous Strike" DDB action: 1d6 Thunder on a melee weapon hit, spending a use. */
export default class ThunderousStrike extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      activationType: "special",
      activationCondition: "You hit with a melee weapon attack",
      targetType: "creature",
      addItemConsume: true,
      data: {
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["thunder"] })] }),
      },
    };
  }

}
