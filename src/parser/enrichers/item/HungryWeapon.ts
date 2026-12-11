import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemHeal, itemProperty } from "./_ItemActivities";
import { permanentDuration, specialRange } from "../data/ActivityShapes";

/**
 * Hungry weapons (Exploring Eberron), every weapon record and DDB's "Hungry Weapon" root. Bond is a
 * Bonus Action while attuned (Bonded, until you end it as a Magic action): the weapon is bound to
 * your hand. While bonded, Drain Life spends one of your Hit Dice on a hit for extra necrotic damage
 * of the die plus your Constitution modifier, as a damage activity per die size (the smallest or the
 * largest you have, as dnd5e consumes them), and Drain Life: Heal restores the same amount, entered
 * as the situational bonus. The penalties for wielding it unattuned are described.
 */
export default class HungryWeapon extends WeaponProperties {

  static BOND = "Bond";

  static drain(size: "Smallest" | "Largest"): IDDBAdditionalActivity {
    const drain = itemProperty(`Drain Life (${size} Hit Die)`, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd + @abilities.con.mod", types: ["necrotic"] })],
      condition: "While bonded, you hit a creature with this weapon: expend one Hit Die. You regain Hit Points equal to the extra damage (Drain Life: Heal)",
      range: specialRange("The creature hit"),
      noeffect: true,
    });
    foundry.utils.setProperty(drain, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(drain, "build.generateConsumption", true);
    foundry.utils.setProperty(drain, "build.consumptionOverride", {
      targets: [{ type: "hitDice", target: size.toLowerCase(), value: "1", scaling: { mode: "", formula: "" } }],
      scaling: { allowed: false, max: "" },
    });
    return drain;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(HungryWeapon.BOND, {
        activationType: "bonus",
        condition: "While attuned to and wielding the weapon: tendrils from the hilt burrow into your flesh. End the bond as a Magic action",
        duration: permanentDuration(),
        effects: true,
      }),
      HungryWeapon.drain("Smallest"),
      HungryWeapon.drain("Largest"),
      itemHeal("Drain Life: Heal", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }), {
        condition: "Enter the Drain Life damage dealt as the situational bonus",
        selfTarget: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Hungry Weapon: Bonded",
      activityMatch: HungryWeapon.BOND,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Secure Grip: the weapon is bound to your hand and can't be removed from your grasp, voluntarily or involuntarily (one hand, for a Two-Handed weapon). Drain Life: when you hit with it, you can expend a Hit Die for extra Necrotic damage and healing.",
      },
    }];
  }

}
