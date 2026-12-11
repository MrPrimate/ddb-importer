import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Until the end of the mutate's next turn attack rolls against it have Disadvantage, an AC5e and
 * midi grant, as dnd5e's attack roll data only carries the attacker. The effect is applied on the
 * mutate's own turn, which a targetEnd expiry skips, so it ends at the end of its next turn.
 */
export default class PhantasmalDuplicates extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\battack rolls against the [\w ]+? are made with disadvantage\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Phantasmal Duplicates",
        ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
        midiChanges: [C.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")],
        options: {
          expiry: "targetEnd",
          description: "Attack rolls against it have Disadvantage until the end of its next turn.",
        },
      },
    ];
  }

}
