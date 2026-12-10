import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Araliaephyllum sp. Healing Balm (Dr Dhrolin's Dictionary of Dinosaurs): applied to a creature
 * during a Short Rest, it heals 1d6 + 2 and raises its speed by 10 feet for 24 hours. DDB's parse
 * was a utility with no healing.
 */
export default class AraliaephyllumHealingBalm extends DDBEnricherData {

  static BALM = "Apply the Balm";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: AraliaephyllumHealingBalm.BALM,
      activationType: "special",
      activationCondition: "Crushed into a paste and applied to a creature's wound during a Short Rest",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "2", type: "healing" }),
        duration: activityDuration({ units: "hour", value: "24" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Theropod-footed Balm",
      activityMatch: AraliaephyllumHealingBalm.BALM,
      options: { transfer: false, durationSeconds: 86400, description: "Your speed increases by 10 feet." },
      changes: [DDBEnricherData.ChangeHelper.addChange("10", 20, "system.attributes.movement.speeds.walk")],
    }];
  }

}
