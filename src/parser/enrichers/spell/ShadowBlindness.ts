import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A hit negates the target's innate darkvision for the spell's round. Darkvision from a spell or a
 * magic item is unaffected, so the effect, which zeroes the darkvision sense, is removed by hand on
 * such a target. Token vision is not changed.
 */
export default class ShadowBlindness extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadow Blindness",
        activityMatch: "Cast",
        options: {
          expiry: "sourceStart",
          description: "Your innate darkvision is negated until the spell ends. Darkvision from a spell or a magic item still works, and your other senses are unaffected.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("0", 60, "system.attributes.senses.ranges.darkvision"),
        ],
      },
    ];
  }

}
