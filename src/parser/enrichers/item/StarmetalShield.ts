import DDBEnricherData from "../data/DDBEnricherData";
import { ACTOR_PROF_ATTACK_BONUS, itemActivity } from "./_ItemActivities";
import { feetRange, targetPatch } from "../data/ActivityShapes";

/**
 * Starmetal Shield (The Griffon's Saddlebag: Book One): a hovering shield paired with a gauntlet, giving
 * +1 AC instead of a shield's +2 (the armor value), +3 against an attack made with a metal weapon or
 * projectile (a disabled +2 AC toggle). A Magic action throws it at up to three creatures, objects or
 * points, the first within 30 feet and each other within 10 feet of the one before, ignoring Half and
 * Three-Quarters Cover: a proficient ranged attack against each, 2d8 Slashing on a hit, with your
 * Strength or Dexterity (Shooting Star, one attack per ability, in place of DDB's empty damage).
 */
export default class StarmetalShield extends DDBEnricherData {

  static shootingStar(ability: string, label: string): IDDBAdditionalActivity {
    return itemActivity(`Shooting Star (${label})`, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      noeffect: true,
      // the factory leaves attacks visible unattuned, but this throw is the shield's magic
      requireMagic: true,
      data: {
        attack: { ability, bonus: ACTOR_PROF_ATTACK_BONUS, type: { value: "ranged", classification: "weapon" } },
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: ["slashing"], bonus: "@mod" })],
        },
      } as Partial<I5eActivity>,
    }, {
      generateAttack: true,
      generateDamage: true,
      activationOverride: {
        type: "action",
        value: 1,
        condition: "While wearing the gauntlet, throw the shield: make an attack against each of up to three targets, the first within 30 feet and each other within 10 feet of the one before. The targets gain no benefit from Half or Three-Quarters Cover",
      },
      rangeOverride: feetRange("30"),
      targetOverride: targetPatch({
        type: "any",
        count: "3",
        choice: false,
        special: "Creatures, objects or points",
        template: {},
        override: true,
      }) as IDDBActivityBuild["targetOverride"],
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      StarmetalShield.shootingStar("str", "Strength"),
      StarmetalShield.shootingStar("dex", "Dexterity"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Starmetal Shield: Metal Deflection",
      changes: [DDBEnricherData.ChangeHelper.signedAddChange("2", 20, "system.attributes.ac.bonus")],
      options: {
        transfer: true,
        disabled: true,
        description: "When you are targeted by an attack roll made with a metal weapon or projectile, the shield's bonus to AC is +3 instead of +1. Enable this effect for such an attack.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return { data: { system: { armor: { value: 1 } } } };
  }

}
