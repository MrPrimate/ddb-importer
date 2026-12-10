import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Runic Ammunition (The Griffon's Saddlebag: Book One), and its arrow, bolt, firearm bullet, needle and
 * sling bullet records: +1 ammunition (DDB's). A concentrating creature it hits has Disadvantage on the
 * save to maintain Concentration (Runic Disruption, in place of DDB's bare utility); the piece then
 * becomes nonmagical (text).
 */
export default class RunicAmmunition extends DDBEnricherData {

  static DISRUPT = "Runic Disruption";

  override get activity(): IDDBActivityData {
    return {
      name: RunicAmmunition.DISRUPT,
      activationType: "special",
      activationCondition: "The ammunition hits a creature that is concentrating. The piece then becomes nonmagical",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "spec", value: "", special: "The creature hit" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  // the hit's own save only: AC5e removes it after one save, the core fallback is removed by hand
  override get effects(): IDDBEffectHint[] {
    const options = { transfer: false, durationSeconds: 6 };
    return [
      {
        name: "Runic Ammunition: Disrupted",
        activityMatch: RunicAmmunition.DISRUPT,
        ac5eOnly: true,
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("usesCount=1; 1", 20, "flags.automated-conditions-5e.concentration.disadvantage")],
        options: { ...options, description: "Disadvantage on the saving throw to maintain Concentration against this hit. Apply it before the hit's damage." },
      },
      {
        name: "Runic Ammunition: Disrupted",
        activityMatch: RunicAmmunition.DISRUPT,
        ac5eNever: true,
        changes: [DDBEnricherData.ChangeHelper.concentrationRollModeChange(DDBEnricherData.ChangeHelper.DISADVANTAGE)],
        options: { ...options, description: "Disadvantage on the saving throw to maintain Concentration against this hit. Apply it before the hit's damage and remove it after that save." },
      },
    ];
  }

}
