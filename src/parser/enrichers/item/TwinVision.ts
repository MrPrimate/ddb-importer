import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Twin Vision (Obojima: Tales from the Tall Grass): shared with another creature, each drinking half,
 * it lets the first drinker see through the second's eyes (and senses) for 8 hours, blind to its own
 * while it does, within 1 mile. Share targets you and that creature with a Twin Vision effect for the
 * duration; switching the shared sight on and off with an action is by hand.
 */
export default class TwinVision extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Share",
      activationCondition: "You and one other creature each drink half the potion; the first drinker sees through the second's eyes",
      targetType: "creature",
      targetCount: "2",
      overrideTarget: true,
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Twin Vision",
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "The first drinker can see through the second's eyes, gaining its special senses and blind to its own while doing so. Either can use an action to stop or restart the shared sight. It fails beyond 1 mile.",
        },
      },
    ];
  }

}
