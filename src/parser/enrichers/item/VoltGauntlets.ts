import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { damagePatch, instantDuration, permanentDuration, specialRange, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Volt Gauntlets (The Griffon's Saddlebag: Book One): Unarmed Strikes made with your fists deal Piercing
 * damage instead of Bludgeoning (Spiked Fists, an enchantment on the Unarmed Strike). 6 charges, 1d6 back
 * at dawn (DDB's): a charge on an Unarmed Strike hit deals an extra 1d8 Lightning, and the target makes a
 * DC 15 Constitution save or can't make Opportunity Attacks until the start of its next turn (Shocking
 * Strike, DDB's save, the damage dealt either way).
 */
export default class VoltGauntlets extends DDBEnricherData {

  static FISTS = "Spiked Fists";

  static SHOCK = "Shocking Strike";

  override get activity(): IDDBActivityData {
    return {
      name: VoltGauntlets.SHOCK,
      activationType: "special",
      activationCondition: "You hit a creature with an Unarmed Strike using the gauntlets. Apply Jolted only on a failure",
      overrideActivation: true,
      data: {
        range: specialRange("The creature hit"),
        damage: damagePatch({ onSave: "full" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(VoltGauntlets.FISTS, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "special",
        activationCondition: "Enchant your Unarmed Strike while wearing the gauntlets",
        data: {
          duration: permanentDuration(),
          restrictions: weaponRestrictions({ allowMagical: true }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        type: "enchant",
        name: VoltGauntlets.FISTS,
        activityMatch: VoltGauntlets.FISTS,
        // above Martial Arts' custom die (priority 10)
        changes: [
          helper.overrideChange("{} (Volt Gauntlets)", 30, "name"),
          helper.overrideChange("piercing", 30, "system.damage.base.types"),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Unarmed Strikes made with your fists deal Piercing damage instead of Bludgeoning.",
        },
      },
      {
        name: "Volt Gauntlets: Jolted",
        activityMatch: VoltGauntlets.SHOCK,
        options: {
          transfer: false,
          expiry: "targetStart",
          description: "Can't make Opportunity Attacks until the start of your next turn.",
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
