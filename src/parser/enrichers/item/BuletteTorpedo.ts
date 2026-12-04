import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";

/**
 * Bulette Torpedo (The Griffon's Saddlebag: Book Two): a +2 javelin (DDB's bonus) that can be thrown
 * into the ground to burrow to a target. On a 20 with such an attack, the eruption deals an extra
 * 1d6 bludgeoning and 1d6 slashing, and a Large or smaller target makes a DC 16 Strength or
 * Dexterity save (its choice) or falls Prone. Ranged attacks with it against a prone creature have
 * no Disadvantage, by hand.
 */
export default class BuletteTorpedo extends WeaponProperties {

  static ERUPTION = "Eruption";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(BuletteTorpedo.ERUPTION, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str", "dex"], formula: "16" },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["bludgeoning"] }),
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["slashing"] }),
        ],
        // the damage is from the hit; only the Prone is saved against
        onSave: "full",
        condition: "When you roll a 20 on an attack roll with the javelin thrown into the ground: the extra damage, and a Large or smaller target saves (its choice of ability) or falls Prone",
        range: weaponRange(this),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Status: Prone",
        activityMatch: BuletteTorpedo.ERUPTION,
        statuses: ["prone"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
    ];
  }

}
