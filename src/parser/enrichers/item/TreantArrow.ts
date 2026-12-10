import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, specialDuration } from "../data/ActivityShapes";

/**
 * Treant Arrow (Flee, Mortals!): a creature the arrow damages is Restrained by sprouting vines until
 * it or a creature within reach succeeds on DC 15 Strength (Athletics) or Dexterity (Acrobatics) as
 * an action (DDB's escape check); once it restrains a creature it is a mundane arrow. The parse left
 * an action utility describing nothing.
 */
export default class TreantArrow extends DDBEnricherData {

  static VINES = "Restraining Vines";

  override get activity(): IDDBActivityData {
    return {
      name: TreantArrow.VINES,
      primaryOnly: true,
      activationType: "special",
      activationCondition: "When a creature takes damage from the arrow; the arrow then becomes a mundane arrow",
      overrideActivation: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: activityRange({ units: "spec", value: "" }),
        duration: specialDuration("Until freed with a DC 15 Strength (Athletics) or Dexterity (Acrobatics) check"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Treant Arrow: Restrained",
        activityMatch: TreantArrow.VINES,
        statuses: ["Restrained"],
        options: {
          transfer: false,
          description: "Restrained by vines until you, or a creature within reach, succeed on a DC 15 Strength (Athletics) or Dexterity (Acrobatics) check as an action.",
        },
      },
    ];
  }

}
