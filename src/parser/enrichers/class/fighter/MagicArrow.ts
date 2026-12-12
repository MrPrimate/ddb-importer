import DDBEnricherData from "../../data/DDBEnricherData";
import { weaponRestrictions } from "../../data/ActivityShapes";

export default class MagicArrow extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        restrictions: weaponRestrictions(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      type: "enchant",
      magicalBonus: {
        makeMagical: true,
      },
    }];
  }

}
