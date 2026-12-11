import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { activityDuration, feetRange, instantDuration, meleeWeaponAttack } from "../data/ActivityShapes";

/**
 * Overgrown Barkshield (Heliana's Guide to Monster Hunting: Part 2). Bark Armour (an action, DDB's once
 * per long rest) wraps the shield around you for an hour: 1d8 (Rare 3d8, Very Rare 5d8) temporary hit
 * points and the barkskin spell's benefit (an AC of at least 16, no Concentration), with Advantage on
 * saves against being poisoned (an AC5e opt-in, described without it); you can't hold a shield. Vines
 * and Thorns, while attuned, is an action's melee attack at +5 (+8, +10) against a target within 30
 * feet for 2d8 (3d8, 4d8) piercing, pulling a Large or smaller target up to 10 feet closer. DDB's
 * unsuffixed record reads as Uncommon.
 */
export default class OvergrownBarkshield extends DDBEnricherData {

  static BARK = "Bark Armour";

  get recordName(): string {
    return this.ddbName;
  }

  tier<T>(values: { uncommon: T; rare: T; "very rare": T }): T {
    return rarityValue(this.recordName, values);
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: OvergrownBarkshield.BARK,
      activationType: "action",
      activationCondition: "Place the shield on your torso and speak the command word. While it lasts you can't hold a shield; end it early as an action",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: this.tier({ uncommon: 1, rare: 3, "very rare": 5 }), denomination: 8, types: ["temphp"] }),
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const vines = itemProperty("Vines and Thorns", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: this.tier({ uncommon: 2, rare: 3, "very rare": 4 }), denomination: 8, types: ["piercing"] })],
      activationType: "action",
      condition: "While attuned, animate one of the shield's vines. On a hit, a Large or smaller creature, or an object under 500 pounds, is pulled up to 10 feet closer to you",
      range: feetRange("30"),
      noeffect: true,
      requireMagic: true,
      data: {
        attack: meleeWeaponAttack({
          ability: "none",
          bonus: this.tier({ uncommon: "5", rare: "8", "very rare": "10" }),
          flat: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    });
    return [vines];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: OvergrownBarkshield.BARK,
      activityMatch: OvergrownBarkshield.BARK,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "The barkskin spell's benefit (your AC can't be less than 16), Advantage on saving throws against being poisoned, and you can't hold a shield.",
      },
      changes: [helper.upgradeChange("16", 20, "system.attributes.ac.min")],
      ac5eChanges: [helper.ac5eChange(`optin; name=${OvergrownBarkshield.BARK}; description=A saving throw against being poisoned`, 20, "flags.automated-conditions-5e.save.advantage")],
    }];
  }

}
