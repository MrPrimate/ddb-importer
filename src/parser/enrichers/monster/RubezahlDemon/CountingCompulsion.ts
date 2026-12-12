import { ACTOR } from "../../../../config/dictionary/actor/actor";
import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, selfTarget, specialActivation } from "../../data/ActivityShapes";

/**
 * Counting Compulsion: when a creature uses an action to point out an ordered group of objects, the
 * rubezahl counts them and, until the end of its next turn, has Disadvantage on attack rolls and
 * ability checks and can't take reactions. A special activation applies that to itself; the lost
 * reactions need midi-qol or AC5e. Groups it has already counted are tracked by hand.
 */
export default class CountingCompulsion extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Count",
      data: {
        activation: specialActivation("A creature uses an action to point out an ordered group of objects the rubezahl can see"),
        range: selfRange(),
        target: selfTarget(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Counting Compulsion",
        options: { expiry: "targetEnd", description: "Disadvantage on attack rolls and ability checks, and can't take reactions." },
        changes: [
          C.disadvantageAttackChange(),
          ...ACTOR.abilities.map((ability) => C.disadvantageAbilityCheckChange(ability.value)),
        ],
        midiChanges: [C.midiNoReactionsChange()],
        ac5eChanges: [C.ac5eNoReactionsChange()],
      },
    ];
  }

}
