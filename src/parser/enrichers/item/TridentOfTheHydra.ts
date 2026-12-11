import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Trident of the Hydra (The Griffon's Saddlebag: Book One): a +1 Trident without the Versatile property.
 * Thrown, its fork splits into three spears for three ranged attack rolls, each dealing 1d6 Piercing plus
 * the +1, adding your ability modifier only when negative (Hydra Throw, in place of DDB's Restriction
 * attack): roll it once per spear.
 */
export default class TridentOfTheHydra extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const hydra = itemActivity("Hydra Throw", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      noeffect: true,
      data: {
        attack: { type: { value: "ranged", classification: "weapon" } },
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["piercing"], bonus: "min(0, @mod) + 1" })],
        },
      } as Partial<I5eActivity>,
    }, {
      generateAttack: true,
      // the trident's own thrown range (20/60), so the long range keeps its Disadvantage
      generateRange: false,
      generateDamage: true,
      activationOverride: {
        type: "action",
        value: 1,
        condition: "Throw the trident: make three ranged attack rolls, one per spear (use this once per spear)",
      },
      targetOverride: targetPatch({
        type: "creature",
        count: "1",
        choice: false,
        template: {},
        override: true,
      }) as IDDBActivityBuild["targetOverride"],
    });
    return [hydra];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = (system.properties ?? []).filter((property) => property !== "ver");
      },
    };
  }

}
