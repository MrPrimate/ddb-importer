import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The cast turns the caster invisible for the hour rather than rolling the first attack's damage.
 * The extra damage is an AC5e opt-in on that attack, read from the applied effect's spell level
 * (`@spellLevel`), and `once` deletes the effect when it is used, as the attack ends the spell.
 * A miss rolls no damage, so nothing spends `once` and the descriptions tell the player to remove
 * the effect. The Extra Damage activity rolls the same dice without AC5e. Moving 5 feet also ends
 * the spell, which is left to the player.
 */
export default class AmbushPrey extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Extra Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          allowCritical: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: 1,
            condition: "Your first attack while invisible against a target unaware of you; the attack ends the spell",
          },
          generateTarget: true,
          targetOverride: {
            override: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: {},
          },
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              types: DDBEnricherData.allDamageTypes(),
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ambush Prey",
        activityMatch: "Cast",
        statuses: ["Invisible"],
        options: {
          expiry: null,
          description: "Invisible, with Advantage on Dexterity (Stealth) checks to remain hidden. Moving 5 feet or more from where you cast the spell ends it. Your first attack against a target unaware of you deals 1d6 extra damage, +1d6 per slot level above 2nd. That attack ends the spell, hit or miss: on a miss, remove this effect.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageSkillChange("ste"),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=(@spellLevel - 1)d6; once; optin; name=Ambush Prey; description=First attack against a target unaware of you, which ends the spell, so remove the effect if it misses",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
        daeSpecialDurations: ["1Attack"],
      },
    ];
  }

}
