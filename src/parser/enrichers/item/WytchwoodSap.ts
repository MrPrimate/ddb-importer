import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Wytchwood Sap (The Crooked Moon Part One): a Bonus Action coats one weapon or up to three pieces
 * of ammunition for a minute, and the first damage it deals adds 3d8 of a chosen type (each damage
 * activity offers the six types). With Heightened Potency, matching dice on that roll deal 2d8 of
 * the same type to another creature within 30 feet. Coating spends the sap and keeps it on the sheet
 * at quantity 0 for the damage that follows. DDB parsed one damage roll with both amounts untyped.
 */
export default class WytchwoodSap extends DDBEnricherData {

  static TYPES = ["acid", "cold", "fire", "lightning", "poison", "thunder"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Coat Weapon",
      activationType: "bonus",
      activationCondition: "Coat one weapon or up to three pieces of ammunition and choose a damage type: Acid, Cold, Fire, Lightning, Poison, or Thunder",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      removeDamageParts: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1", special: "Or until its damage is dealt" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemProperty("Sap Damage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: WytchwoodSap.TYPES })],
        condition: "A creature takes damage from the coated weapon or ammunition within the minute: the chosen type",
        range: { value: null, units: "spec", special: "The creature damaged" },
        noeffect: true,
        data: instant,
      }),
      itemProperty("Heightened Potency: Sap Splash", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: WytchwoodSap.TYPES })],
        condition: "Heightened Potency only: two or more of the sap's d8s rolled the same number. Another creature within 30 feet of the creature the sap damaged takes the same type",
        range: { value: null, units: "spec", special: "Another creature within 30 feet of the creature the sap damaged" },
        noeffect: true,
        data: instant,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
