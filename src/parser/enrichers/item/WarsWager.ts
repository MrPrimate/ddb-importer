import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityRoll, damagePatch } from "../data/ActivityShapes";

/**
 * War's Wager: after a hit you can roll a second d20. On 11 or higher the hit becomes a Critical
 * Hit; on 10 or lower the axe scores a Critical Hit against you instead, and that damage ignores
 * Resistance and Immunity. The second d20 is its own roll (Wager), and the backfire its own damage
 * activity against the wielder.
 */
export default class WarsWager extends WeaponProperties {

  static RICOCHET = "Ricochet";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const wager = itemFeature("Wager", {
      condition: "When you hit with the axe, before rolling damage: on 11 or higher the hit becomes a Critical Hit; on 10 or lower it glances harmlessly off the target and you use Ricochet",
      roll: activityRoll({ formula: "1d20", name: "Wager" }),
    });
    // both are the wielder's choice after a hit, never midi's automatic follow-up to the attack
    foundry.utils.setProperty(wager, "overrides.midiOtherActivityCompatible", false);
    return [
      wager,
      itemProperty(WarsWager.RICOCHET, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        selfTarget: true,
        condition: "Your second d20 rolls 10 or lower: the axe scores a Critical Hit against you (roll its damage as a Critical Hit)",
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, bonus: "@abilities.str.mod + 1", types: ["slashing"] }),
        ],
        noeffect: true,
        midiOtherActivityCompatible: false,
        data: { damage: damagePatch({ critical: true }) } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.ignoreDamageReductionEffect("War's Wager: Ricochet", "ALL", {
      conditions: this.selfActivityFilter(WarsWager.RICOCHET),
    });
  }

}
