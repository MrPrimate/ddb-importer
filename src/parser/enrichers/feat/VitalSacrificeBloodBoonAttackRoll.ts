import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/** Tal'Dorei Reborn Vital Sacrifice, the "Blood Boon - Attack Roll" use of a blood boon. */
export default class VitalSacrificeBloodBoonAttackRoll extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "rollViSBBARfeNe1",
      name: "Blood Boon: Attack Roll",
      activationType: "special",
      addItemConsume: true,
      activationCondition: "You make an attack roll; spend a boon to add the roll",
      targetType: "self",
      data: {
        duration: durationPatch({ units: "inst", override: true }),
        roll: { name: "Attack Roll Bonus", formula: "1d6", prompt: false, visible: true },
      },
    };
  }

}
