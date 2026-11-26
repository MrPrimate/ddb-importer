import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed Wisdom save moves the target to last place in the initiative order from the start of the
 * next round. The marker records it; the combat tracker order is changed by hand.
 */
export default class Delay extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Delay: Last in Initiative",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "From the start of the next round, this creature takes its turns last in the initiative order.",
        },
      },
    ];
  }

}
