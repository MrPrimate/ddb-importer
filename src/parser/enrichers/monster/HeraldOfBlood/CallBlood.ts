import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { selfTarget, selfRange, specialActivation } from "../../data/ActivityShapes";

/**
 * Call Blood: the herald "then gains temporary hit points equal to the single highest amount of
 * necrotic damage dealt", which DDB writes "temporary hit points;temporary hp", out of reach of the
 * parser's drain reading. The amount is entered as the situational bonus on a 0 temporary hit point
 * roll. The exhaustion for failing by 5 or more is by hand.
 */
export default class CallBlood extends _MonsterFeatureSupport {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!(/\bgains temporary hit points\b[^.]*\bsingle highest amount\b/i).test(this.text)) return [];
    return [
      this.extra("Temporary Hit Points", "ddbCallBloodTmp1", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        generateHealing: true,
        healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"] }),
        activationOverride: specialActivation("After Call Blood: temporary hit points equal to the single highest necrotic damage dealt (enter it as the situational bonus)."),
        targetOverride: selfTarget(),
        rangeOverride: selfRange(),
      }),
    ];
  }

}
