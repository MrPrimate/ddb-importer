import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  itemProperty, noExtraAttackDamage, offMidiHitPath, weaponDamageBonus, weaponDamageEnchantment,
} from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Rocborne Hand Ballista (The Griffon's Saddlebag: Book One): a +1 heavy crossbow using twice the
 * ammunition (text) that, once attuned, deals an extra 1d10 Piercing damage on a hit (Roc's Screech,
 * an attunement-gated damage enchantment in place of DDB's Restriction part). 5 charges, 1d4 + 1 back
 * at dawn (DDB's): a charge on a ranged hit against a Huge or smaller creature forces a DC 16
 * Constitution save, Speed 0 and no Opportunity Attacks until the start of its next turn on a failure
 * (Pin the Prey, DDB's save given its effect).
 */
export default class RocborneHandBallista extends WeaponProperties {

  static PIN = "Pin the Prey";

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty(RocborneHandBallista.PIN, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You hit a Huge or smaller creature with a ranged attack roll using the crossbow. Apply the effect only on a failure",
        save: { ability: ["con"], formula: "16" },
        range: { value: null, units: "spec", special: "The creature hit" },
        charges: "1",
        data: { duration: activityDuration({ units: "round", value: "1" }) },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponDamageEnchantment(
        "Rocborne Hand Ballista: Roc's Screech",
        [weaponDamageBonus(this, "1d10[piercing]")],
        { description: "While you are attuned to it, the crossbow deals an extra 1d10 Piercing damage on a hit." },
      ),
      {
        name: "Rocborne Hand Ballista: Pinned",
        activityMatch: RocborneHandBallista.PIN,
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange(0)],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetStart",
          description: "Speed 0, and you can't make Opportunity Attacks, until the start of your next turn.",
        },
      },
    ];
  }

}
