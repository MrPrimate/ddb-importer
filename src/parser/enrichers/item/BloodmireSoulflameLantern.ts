import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, optinSkillAdvantage } from "./_ItemActivities";

/**
 * Bloodmire Soulflame Lantern (The Griffon's Saddlebag: Book Two): once attuned it sheds bright
 * light in 30 feet and dim light for 30 more (token light while on your person; a bonus action
 * resizes it between 10 and 30 feet each or shapes it as a cone, by hand). On your person:
 * Advantage on Wisdom (Perception) checks relying on sight (an AC5e opt-in), DDB's necrotic
 * resistance, disease immunity and truesight; when reduced to 0 hit points, a reaction spends a Hit
 * Die to heal by it plus Constitution (not again for 1d12 hours: one use kept across re-imports,
 * restored by hand); and a creature in the light that drops a living target gains 1d8 temporary
 * hit points. The curse takes another Hit Die whenever you gain or spend any (by hand, with Feed
 * the Flame, which is also its action to sacrifice one); 24 hours unfed, you die.
 */
export default class BloodmireSoulflameLantern extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Adjust the Light",
      activationCondition: "Expand or reduce the light (10 to 30 feet each), and blacken or clear the panels to shed it in a radius, a cone or not at all",
      overrideActivation: true,
      noTemplate: true,
      overrideTemplate: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: { value: "", units: "perm", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Soulflame Recovery", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noConsumeTargets: false,
        addActivityConsume: true,
        additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: "1", scaling: { mode: "", formula: "" } }],
        data: {
          // "for 1d12 hours" has no rest period: one use, restored by hand
          uses: { spent: 0, max: "1", recovery: [] },
          healing: DDBEnricherData.basicDamagePart({ customFormula: "max(1, @consumed.hd + @abilities.con.mod)", types: ["healing"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "reaction", value: 1, condition: "When you are reduced to 0 hit points but not killed outright: spend one Hit Die (your largest; pick another by hand), then the curse takes another if you have any (use Feed the Flame). Can't be used again for 1d12 hours" },
      }),
      itemActivity("Feed the Flame", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "1", scaling: { mode: "", formula: "" } }],
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "The curse: open the door and hold your hand over the flame, or whenever you gain or spend Hit Dice (no action), sacrifice one Hit Die (pick another by hand). Unfed for 24 hours, you die" },
      }),
      itemActivity("Soulflame Vigor", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["temphp"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "When a creature within the lantern's light (including you) reduces a living target to 0 hit points" },
        rangeOverride: { override: true, value: "60", units: "ft", special: "" },
        targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Bloodmire Soulflame Lantern: Light",
        tokenChanges: [
          helper.upgradeChange(30, 20, "token.light.bright"),
          helper.upgradeChange(60, 20, "token.light.dim"),
          helper.overrideChange("#c8102e", 20, "token.light.color"),
          helper.overrideChange("0.4", 20, "token.light.alpha"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "A crimson flame sheds bright light in a 30-foot radius and dim light for an additional 30 feet. Fiends and undead in the bright light gain no benefit from damage resistances or effects that trigger at 0 hit points.",
        },
      },
      ...optinSkillAdvantage(
        "Bloodmire Soulflame Lantern: Sight",
        "prc",
        "Wisdom (Perception) check that relies on sight",
        "Advantage on Wisdom (Perception) checks that rely on sight.",
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
