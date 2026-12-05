import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Vermin Dominion (Circle of Vermin, D&D Beyond Drops December 2026). Biting Assault: when the swarm
 * familiar's Biting Menace deals damage, the target makes a Strength save against the spell save DC
 * or has the Prone condition. Swarm Defense is DDB's lone option, and its resistance modifiers
 * would apply all the time; the resistance only holds while Vermin Protectors is active, so the
 * option is not built, its modifiers are refused, and VerminProtectors carries the resistance on
 * the effect its Emanation applies from level 14.
 */
export default class VerminDominion extends DDBEnricherData {

  override get noChoiceBuild(): boolean {
    return true;
  }

  override get noSuppressedChoiceModifiers(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Biting Assault",
      activationType: "special",
      activationCondition: "Your swarm familiar deals damage using Biting Menace",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        save: {
          ability: ["str"],
          dc: { calculation: "spellcasting", formula: "" },
        },
        damage: { onSave: "none", parts: [] },
        range: { value: null, units: "spec", special: "The swarm familiar's target", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        activityMatch: "Biting Assault",
        statuses: ["prone"],
      },
    ];
  }

}
