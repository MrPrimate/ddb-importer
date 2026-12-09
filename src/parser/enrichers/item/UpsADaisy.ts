import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Ups-A-Daisy (Obojima: Tales from the Tall Grass): poured over a creature or object, it awakens the
 * target as the Awaken spell does, and the awakened target is Charmed by you for 1 year instead of 30
 * days. Pour is an action at touch applying that Charmed effect; the awakening itself is by hand.
 */
export default class UpsADaisy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      activationType: "action",
      overrideActivation: true,
      activationCondition: "Pour it over a creature or object to awaken it, as the Awaken spell; the Charmed ends early if you or your allies harm it",
      targetType: "creatureOrObject",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ups-A-Daisy: Awakened",
        statuses: ["Charmed"],
        options: {
          transfer: false,
          durationSeconds: 31536000,
          description: "Awakened as by the Awaken spell, and Charmed by the creature that poured the potion for 1 year.",
        },
      },
    ];
  }

}
