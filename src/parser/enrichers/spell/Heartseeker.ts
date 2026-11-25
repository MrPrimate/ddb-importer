import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieDamageActivities } from "./_HitDiceSpell";

/**
 * Grim Hollow blood magic: six Hit Point Dice are spent with the slot, and a hit with the ranged
 * spell attack deals those dice as Piercing damage, so there is one attack per die size. DDB sends
 * the spell as a save only.
 *
 * 2014: at the start of the target's next turn, and each turn after, it saves; each failure widens
 * the critical range of attacks against it by 1 (19-20 after the first, applied here; the later
 * widening is left to the table), and three successes end the spell.
 * 2024: the first hit against the target after each of its turns is a Critical Hit (an AC5e opt-in
 * on the attacker's damage roll); a success on its end-of-turn save deals 3d8 Necrotic and ends the
 * spell.
 */
export default class Heartseeker extends DDBEnricherData {

  static ATTACK_NAMES = ["Attack (d6)", "Attack (d8)", "Attack (d10)", "Attack (d12)"];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  get saveActivity(): IDDBAdditionalActivity {
    return {
      init: {
        name: "Heart Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      },
      build: {
        generateSave: true,
        generateDamage: false,
        noSpellslot: true,
        generateConsumption: false,
        generateDuration: true,
        durationOverride: { units: "inst", concentration: false },
        activationOverride: {
          type: "special",
          value: 1,
          condition: this.is2014
            ? "At the start of each of the target's turns while the arrow is lodged"
            : "At the end of each of the target's turns while the arrow is lodged",
        },
      },
      overrides: {
        // the id the parser's own save had, which imported copies already carry
        id: this.is2014 ? "saveHeartsLegacy" : "saveHeartseekerI",
        noConsumeTargets: true,
        noSpellslot: true,
        data: {
          // the card names the running concentration, so Exposed ends with the spell (ConcentrationFollowUp)
          flags: { ddbimporter: { joinConcentration: true } },
        },
      },
    };
  }

  get spellEndsDamage(): IDDBAdditionalActivity {
    return {
      init: {
        name: "Spell Ends Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      },
      build: {
        generateDamage: true,
        generateConsumption: false,
        noSpellslot: true,
        noeffect: true,
        generateDuration: true,
        durationOverride: { units: "inst", concentration: false },
        activationOverride: {
          type: "special",
          value: 1,
          condition: "The target succeeds on its end-of-turn save; the spell then ends",
        },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, type: "necrotic", scalingMode: "none" }),
        ],
      },
      overrides: {
        noConsumeTargets: true,
        noSpellslot: true,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // a 2024 hit lodges the arrow, so the attacks carry its effect
      ...hitDieDamageActivities({ name: "Attack", count: 6, type: "piercing", attack: true })
        .map((activity) => ({ ...activity, build: { ...activity.build, noeffect: this.is2014 } })),
      this.saveActivity,
      ...(this.is2014 ? [] : [this.spellEndsDamage]),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) {
      return [
        {
          name: "Heartseeker: Exposed",
          activityMatch: "Heart Save",
          options: {
            durationSeconds: 60,
            description: "Attacks against this creature score a Critical Hit on a 19 or 20. Each later failed save lowers the range by 1 more; three successful saves end the spell.",
          },
          midiChanges: [
            DDBEnricherData.ChangeHelper.overrideChange("19", 20, "flags.midi-qol.grants.criticalThreshold"),
          ],
          ac5eChanges: [
            DDBEnricherData.ChangeHelper.ac5eChange("set=19", 20, "flags.automated-conditions-5e.grants.attack.criticalThreshold"),
          ],
        },
      ];
    }
    return [
      {
        name: "Heartseeker: Lodged Arrow",
        activitiesMatch: Heartseeker.ATTACK_NAMES,
        options: {
          durationSeconds: 60,
          description: "The first successful attack against this creature after its turn ends is a Critical Hit.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Heartseeker; description=The first hit on this creature after its turn ends",
            20,
            "flags.automated-conditions-5e.grants.damage.critical",
          ),
        ],
      },
    ];
  }

}
