import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed Constitution save poisons the target until the end of the caster's next turn. The
 * disadvantage on the Concentration save against this damage is left to the roll dialog.
 */
export default class Hangover extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hangover: Poisoned",
        statuses: ["Poisoned"],
        options: {
          expiry: "sourceEnd",
          description: "Poisoned until the end of the caster's next turn.",
        },
      },
    ];
  }

}
