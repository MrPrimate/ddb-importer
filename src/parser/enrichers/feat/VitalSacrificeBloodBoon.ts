import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Tal'Dorei Reborn Vital Sacrifice, the "Blood Boon" DDB action: the self inflicted necrotic damage
 * gains a boon, adding one to the feat's uses (see VitalSacrifice for why boons are uses).
 */
export default class VitalSacrificeBloodBoon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "damageVitSBBfNe0",
      name: "Blood Boon",
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      itemConsumeValue: "-1",
    };
  }

}
