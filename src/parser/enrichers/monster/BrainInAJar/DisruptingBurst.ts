import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The target can't take Reactions until the end of its next turn, and it has Disadvantage on saving
 * throws to maintain Concentration until the end of its next turn": the parser's No Reactions effect
 * stays, and the hit adds the Concentration Disadvantage (dnd5e rolls Concentration apart from the
 * Constitution save).
 */
export default class DisruptingBurst extends _MonsterFeatureSupport {

  get disruptsConcentration(): boolean {
    return (/\bDisadvantage on saving throws to maintain Concentration until the end of its next turn\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.disruptsConcentration) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: `${this.key}: Concentration Disadvantage`,
        activityTypesMatch: ["attack"],
        options: {
          expiry: "targetEnd",
          description: "Disadvantage on saving throws to maintain Concentration until the end of its next turn.",
        },
        changes: [C.concentrationRollModeChange(C.DISADVANTAGE)],
      },
    ];
  }

}
