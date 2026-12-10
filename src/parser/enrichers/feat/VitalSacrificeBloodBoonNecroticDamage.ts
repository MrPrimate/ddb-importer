import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/** Tal'Dorei Reborn Vital Sacrifice, the "Blood Boon - Necrotic Damage" use of a blood boon. */
export default class VitalSacrificeBloodBoonNecroticDamage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "damageVitalSfNe2",
      name: "Blood Boon: Necrotic Damage",
      activationType: "special",
      addItemConsume: true,
      activationCondition: "You hit with an attack or spell; spend a boon",
      targetType: "creature",
      targetCount: 1,
      data: {
        duration: durationPatch({ units: "inst", override: true }),
        range: { value: null, units: "spec", special: "The creature you hit", override: true },
      },
    };
  }

}
