import DDBEnricherData from "../data/DDBEnricherData";

/** A failed Wisdom save Frightens the creature until the start of the caster's next turn (DDB ended it on the target's turn). */
export default class FrightfulStart extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frightful Start: Frightened",
        statuses: ["Frightened"],
        options: {
          durationSeconds: null,
          expiry: "sourceStart",
        },
      },
    ];
  }

}
