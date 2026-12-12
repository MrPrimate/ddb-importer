import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/** "Trostani bestows 20 temporary hit points on another creature she can see within 120 feet of her." */
export default class VoiceOfLife extends _MonsterFeatureSupport {

  get grant(): { amount: string; range: string } | null {
    const match = (/\b\w+ bestows (\d+) temporary hit points on another creature [^.]*?within (\d+) feet\b/i).exec(this.text);
    return match ? { amount: match[1], range: match[2] } : null;
  }

  override get type(): IDDBActivityType | null {
    return this.grant ? DDBEnricherData.ACTIVITY_TYPES.HEAL : null;
  }

  override get activity(): IDDBActivityData | null {
    const grant = this.grant;
    if (!grant) return null;
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: rangePatch({ units: "ft", value: grant.range, override: true }),
        healing: DDBEnricherData.basicDamagePart({ bonus: grant.amount, type: "temphp" }),
      },
    };
  }

}
