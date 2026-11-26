import DDBEnricherData from "../data/DDBEnricherData";

/** A hit restrains the target until the end of its next turn. */
export default class LightSnare extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Light Snare: Restrained",
        statuses: ["Restrained"],
        options: {
          expiry: "targetEnd",
          description: "Restrained and magically fixed in place until the end of your next turn.",
        },
      },
    ];
  }

}
