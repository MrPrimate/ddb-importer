import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Talisman of Tormach (Grim Hollow Campaign Guide): when you kill a creature with a melee weapon or
 * an Unarmed Strike, you gain 10 Temporary Hit Points for 1 minute, and while you have any of them
 * your melee weapon attacks and Unarmed Strikes deal an extra 1d6 Necrotic damage.
 */
export default class TalismanOfTormach extends DDBEnricherData {

  static FEAST = "Gore Feast";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: TalismanOfTormach.FEAST,
      activationType: "special",
      activationCondition: "When you kill a creature with a melee weapon or an Unarmed Strike: the Temporary Hit Points last 1 minute (remove any left then); take Gore only if you keep them",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        range: selfRange(),
        healing: DDBEnricherData.basicDamagePart({ customFormula: "10", types: ["temphp"] }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Talisman of Tormach: Gore",
      activityMatch: TalismanOfTormach.FEAST,
      changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1d6[necrotic]", 20, "system.rolls.damage.mwak.bonus")],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "While you have the talisman's Temporary Hit Points, your melee weapon attacks and Unarmed Strikes deal an extra 1d6 Necrotic damage on a hit. Remove this effect when they are gone.",
      },
    }];
  }

}
