import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/** Tal'Dorei Reborn Vital Sacrifice, the "Blood Boon - Reduce Saving Throw" use of a blood boon. */
export default class VitalSacrificeBloodBoonReduceSavingThrow extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "rollVSBBRSTfeNe3",
      name: "Blood Boon: Reduce Saving Throw",
      activationType: "special",
      addItemConsume: true,
      activationCondition: "You cause a creature to make a Strength, Dexterity, or Constitution save; spend a boon and subtract the roll from it",
      targetType: "creature",
      targetCount: 1,
      data: {
        duration: durationPatch({ units: "inst", override: true }),
        roll: { name: "Save Penalty", formula: "1d4", prompt: false, visible: true },
        range: { value: null, units: "spec", special: "The creature making the save", override: true },
      },
    };
  }

}
