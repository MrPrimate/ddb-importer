import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The target must succeed on a DC 16 Intelligence saving throw or take 22 (4d8 + 4) psychic damage,
 * and the next attack roll made against the target before the end of Moghadam's next turn has
 * advantage": the Advantage is an effect on the failed save, ending on the first attack against the
 * target with midi-qol or AC5e, or at the end of Moghadam's next turn.
 */
export default class InformationOverload extends _MonsterFeatureSupport {

  get grantsAdvantage(): boolean {
    return (/\bthe next attack roll made against the target before the end of [\w' ]+? next turn has advantage\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.grantsAdvantage) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Information Overload",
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
