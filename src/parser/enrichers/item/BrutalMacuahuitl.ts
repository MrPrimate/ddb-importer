import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, noExtraAttackDamage } from "./_ItemActivities";

/**
 * Brutal Macuahuitl (The Griffon's Saddlebag: Book Two): bludgeoning or slashing (your choice: both
 * base damage types). On a 20 against a creature, it is marked for death until the start of your next turn: it
 * can't regain hit points, and takes 1d8 necrotic when the mark ends. DDB put the 1d8 on every hit;
 * it is the mark's own damage roll, with the mark an effect for the target.
 */
export default class BrutalMacuahuitl extends WeaponProperties {

  static MARK = "Marked for Death";

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(BrutalMacuahuitl.MARK, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["necrotic"] })],
        condition: "When you roll a 20 on an attack roll with this weapon against a creature: apply the mark now, roll this damage when it ends",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.types", ["bludgeoning", "slashing"]);
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: BrutalMacuahuitl.MARK,
        activityMatch: BrutalMacuahuitl.MARK,
        changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("healing")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Can't regain hit points. When the mark ends, it takes 1d8 necrotic damage.",
        },
      },
    ];
  }

}
