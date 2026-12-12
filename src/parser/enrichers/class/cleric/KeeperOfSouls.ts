import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, descriptionPatch, limitedUses } from "../../data/ActivityShapes";

export default class KeeperOfSouls extends DDBEnricherData {

  // the most Hit Dice of any monster on record (Demilich, 72), the scaling ceiling for the heal
  static MAX_MONSTER_HIT_DICE = 72;

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      targetType: "creature",
      // once until the start of your next turn
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: limitedUses({
          max: "1",
          period: "turnStart",
        }),
        description: descriptionPatch({ chatFlavor: "Enemy dies within 60 feet of you." }),
        // the dying enemy's number of Hit Dice, picked as the scaling when used
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "@scaling",
          types: ["healing"],
        }),
        consumption: consumptionPatch({ scaling: String(KeeperOfSouls.MAX_MONSTER_HIT_DICE) }),
      },
    };
  }

}
