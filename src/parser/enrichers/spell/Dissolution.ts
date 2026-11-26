import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A hit lowers the target's AC by 1 until the end of the caster's next turn. The text limits it to
 * the next attack roll against the target, which the effect cannot count: remove it after that
 * attack.
 */
export default class Dissolution extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dissolution: Weakened",
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
          description: "Your AC is reduced by 1 against the next attack roll made against you before the end of the caster's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("-1", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
