import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Smokepowder (Waterdeep: Dragon Heist): set on fire, dropped or handled roughly, it explodes, fire
 * damage to each creature or object within 20 feet of it (DC 12 Dexterity save for half): 1d6 for a
 * packet, 9d6 for a keg. The parse found the save without the damage. The explosion spends the
 * powder; its use as a firearm's propellant is by hand.
 */
export default class Smokepowder extends DDBEnricherData {

  static #parts(dice: number): I5eDamagePart[] {
    return [DDBEnricherData.basicDamagePart({ number: dice, denomination: 6, types: ["fire"] })];
  }

  static #explosion(dice: number): Partial<IDDBActivityData> {
    return {
      noTemplate: false,
      data: {
        save: { ability: ["dex"], dc: { calculation: "", formula: "12" } },
        damage: { onSave: "half", parts: Smokepowder.#parts(dice) },
        duration: instantDuration(),
        range: { value: null, units: "spec", special: "The smokepowder", override: true },
        target: {
          override: true,
          affects: { type: "creatureOrObject", count: "", choice: false, special: "Each creature or object within 20 feet" },
          template: { type: "radius", size: "20", units: "ft", count: "1", contiguous: false },
        },
      },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    const explosion = Smokepowder.#explosion(1);
    return {
      name: "Explode (Packet)",
      activationType: "special",
      activationCondition: "Set on fire, dropped or handled roughly",
      overrideActivation: true,
      removeDamageParts: true,
      damageParts: Smokepowder.#parts(1),
      ...explosion,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const keg = Smokepowder.#explosion(9);
    return [
      itemActivity("Explode (Keg)", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationCondition: "A keg (five hundred shots) set on fire, dropped or handled roughly",
        noConsumeTargets: false,
        addItemConsume: true,
        ...keg,
      }, {
        generateDamage: true,
        damageParts: Smokepowder.#parts(9),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: { autoDestroy: true } } } };
  }

}
