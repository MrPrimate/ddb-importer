import DDBEnricherData from "../data/DDBEnricherData";
import ReusableHandout from "./_ReusableHandout";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Glowing Poison Recipe (Where Evil Lives): the parsed save describes a dose of the injury poison it
 * teaches, so reading it spends nothing. Its DC is 8 + the maker's Intelligence modifier + proficiency
 * bonus, which the parse left blank. The parse's 10-foot area (the poisoned creature's glow) is
 * dropped: an injury poison hits one creature. Its Poisoned effect also sheds the green light; the
 * Advantage it gives attackers and the loss of invisibility stay in the description.
 */
export default class GlowingPoisonRecipe extends ReusableHandout {

  static POISON = "Glowing Poison";

  override get activity(): IDDBActivityData {
    return {
      name: GlowingPoisonRecipe.POISON,
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "A creature is subjected to a dose of the injury poison (made with alchemist's supplies or a poisoner's kit, 250 gp of materials and 1 hour)",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        save: { ability: ["con"], dc: { calculation: "int", formula: "" } },
        // the parse read the crafting hour as the duration, and its range as self; the dose reaches
        // the target on whatever weapon or ammunition carries it
        duration: activityDuration({ units: "hour", value: "8" }),
        range: { value: null, units: "spec", special: "The poisoned weapon's or ammunition's", override: true },
      },
    };
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Glowing Poison: Poisoned",
        activityMatch: GlowingPoisonRecipe.POISON,
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "Poisoned for 8 hours, shedding bright green light in a 10-foot radius and dim light for 10 feet more. Attack rolls against you have Advantage if the attacker can see you, and you can't benefit from being invisible or hide from creatures who can see you.",
        },
        tokenChanges: [
          helper.upgradeChange(10, 20, "token.light.bright"),
          helper.upgradeChange(20, 20, "token.light.dim"),
          helper.overrideChange("#33ff66", 20, "token.light.color"),
        ],
      },
    ];
  }

}
