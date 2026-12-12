import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * "the next attack roll made against this target before the end of Nafik's next turn has
 * advantage" (Unholy Beam, Fateful Bolt): an effect on the hit, ending on the first attack against
 * the target with midi-qol or AC5e, or at the end of the source's next turn (as Moghadam's
 * Information Overload).
 */
export default class NextAttackAdvantage extends _MonsterFeatureSupport {

  get grantsAdvantage(): boolean {
    return (/\bthe next attack roll made against (?:the|this) target before the end of [\w'’ ]+? next turn has advantage\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.grantsAdvantage) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: `${this.key}: Advantage`,
        activityTypesMatch: ["attack"],
        options: {
          expiry: "sourceEnd",
          description: "The next attack roll made against the target has advantage.",
        },
        daeSpecialDurations: ["isAttacked"],
        midiChanges: [C.overrideChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        ac5eChanges: [C.ac5eChange("once", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      },
    ];
  }

}
