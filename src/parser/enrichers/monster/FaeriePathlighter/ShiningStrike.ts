import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save wreathes the creature in light until the end of the faerie's next turn: attack
 * rolls against it have Advantage (AC5e / midi-qol grants). Losing the invisible condition's
 * benefit is by hand.
 */
export default class ShiningStrike extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bor be wreathed in light until the end of the [\w ]+?'s next turn\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Wreathed in Light",
        activityTypesMatch: ["save"],
        ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        midiChanges: [C.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        options: {
          expiry: "sourceEnd",
          description: "Attack rolls against the creature have Advantage, and it can't benefit from the invisible condition.",
        },
      },
    ];
  }

}
