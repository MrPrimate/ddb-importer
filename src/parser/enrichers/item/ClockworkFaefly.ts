import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemFeature, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Clockwork Faefly (The Griffon's Saddlebag: Book One): two taps (a bonus action) set it hovering 5
 * feet up (Wind Up), and a bonus action and command word move it 20 feet (Fly). Within 60 feet, a
 * Magic action makes it shed light as the light spell (at will) or, once per dawn, cast faerie
 * fire (DC 13) on a 20-foot cube from it, needing no Concentration but ending if it drops to 0 HP
 * (fallbacks for missing spells). It is an object (AC 10, 10 HP) that mending heals 2d6 and that is
 * out for 2 days at 0 HP (by hand), in place of the parse's 2d6 heal.
 */
export default class ClockworkFaefly extends DDBEnricherData {

  static CASTS = [
    { spell: "Light", atWill: true, activation: { type: "action" as const, value: 1, condition: "Within 60 feet of the faefly: it emits the light" } },
    {
      spell: "Faerie Fire",
      dc: 13,
      ignoreProperties: ["concentration"],
      activation: { type: "action" as const, value: 1, condition: "Within 60 feet of the faefly: a 20-foot cube originating from it. It ends early if the faefly drops to 0 Hit Points" },
    },
  ];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Wind Up",
      activationType: "bonus",
      activationCondition: "Tap its head twice: it flutters 5 feet up until a creature grasps it or it drops to 0 Hit Points, following you within 60 feet",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "spec", special: "Until grasped or reduced to 0 Hit Points", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Fly", {
        activationType: "bonus",
        condition: "While it is flying, use a command word: it moves up to 20 feet",
      }),
      ...ownUseCastFallbacks(ClockworkFaefly.CASTS),
      ...ownUseCasts(this, ClockworkFaefly.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, ClockworkFaefly.CASTS);
    dropOwnUseCastFallbacks(this, ClockworkFaefly.CASTS);
  }

}
