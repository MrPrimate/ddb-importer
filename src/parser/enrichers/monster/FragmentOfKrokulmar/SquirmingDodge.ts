import { ACTOR } from "../../../../config/dictionary/actor/actor";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Until the start of the fragment's next turn, attack rolls against it have Disadvantage (an AC5e
 * and midi grant, as dnd5e's attack roll data only carries the attacker) and it makes saving throws
 * with Advantage.
 */
export default class SquirmingDodge extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { targetSelf: true, noTemplate: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\battack roll made against [^.]*\bhas disadvantage\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const saves = (/\bmakes saving throws with advantage\b/i).test(this.text)
      ? ACTOR.abilities.map((ability) => C.advantageAbilitySaveChange(ability.value))
      : [];
    return [
      {
        name: "Squirming Dodge",
        changes: saves,
        ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
        midiChanges: [C.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")],
        options: {
          expiry: "targetStart",
          description: "Attack rolls against it have Disadvantage, and it makes saving throws with Advantage, until the start of its next turn.",
        },
      },
    ];
  }

}
