import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "Each bullywug within 30 feet of the croaker that can hear the song gains 10 temporary hit points." */
export default class Roooooglog extends _MonsterFeatureSupport {

  get amount(): string | null {
    return (/\bgains (\d+) temporary hit points\b/i).exec(this.text)?.[1] ?? null;
  }

  override get type(): IDDBActivityType | null {
    return this.amount ? DDBEnricherData.ACTIVITY_TYPES.HEAL : null;
  }

  override get activity(): IDDBActivityData | null {
    const amount = this.amount;
    if (!amount) return null;
    return {
      targetType: "ally",
      data: {
        healing: DDBEnricherData.basicDamagePart({ bonus: amount, type: "temphp" }),
      },
    };
  }

}
