import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A humanoid that fails the Wisdom save has disadvantage on Wisdom (Perception) checks while the
 * spell lasts; dnd5e takes the matching 5 off its passive Perception for the disadvantage itself. One more target per slot level above 1st (the
 * alternative, 30 more feet of range per level, is left to the caster).
 */
export default class Daydream extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "@item.level",
          choice: false,
          special: "A humanoid you can see, plus one per slot level above 1st (or 30 more feet of range per level instead)",
          override: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Daydream: Distracted",
        options: {
          description: "Disadvantage on Wisdom (Perception) checks and a -5 penalty to passive Perception while the spell lasts.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageSkillChange("prc"),
        ],
      },
    ];
  }

}
