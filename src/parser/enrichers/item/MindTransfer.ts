import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityDuration, specialDuration } from "../data/ActivityShapes";

/**
 * Mind Transfer (Obojima: Tales from the Tall Grass): the first creature to touch you after you
 * drink receives your mind and soul for 1 hour (until you dismiss it as an action, or Dispel Evil and
 * Good targets the creature); you contest it each turn for control while your body lies
 * unconscious. The hour starts at that touch, not at the drink, so the generic tracking effect is
 * untimed, and First Touch applies a fresh 1-hour effect when the touch comes (editing the tracker's
 * duration would count from the drink). The contests are by hand (the parse read a turn with no
 * count).
 */
export default class MindTransfer extends DDBEnricherData {

  static TOUCH = "First Touch";

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "The first creature to touch you receives your mind for 1 hour from that touch (use First Touch then); at the start of each of its turns, contest Intelligence or Wisdom checks to control it until the start of its next turn, while your body is unconscious. It ends early if you dismiss it as an action or Dispel Evil and Good targets the creature",
      data: {
        duration: specialDuration("1 hour from the first touch"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(MindTransfer.TOUCH, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        data: {
          duration: activityDuration({ units: "hour", value: "1" }),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: { type: "special", value: null, condition: "The first creature touches you after you drink Mind Transfer" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mind Transfer: Transferred",
        activityMatch: MindTransfer.TOUCH,
        statuses: ["Unconscious"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Your mind and soul are in the creature that touched you, and your body is Unconscious. At the start of each of its turns, you and it contest Intelligence or Wisdom checks (each your choice); the winner controls it until the start of its next turn. You can end this as an action, and it ends if Dispel Evil and Good targets the creature. If the creature dies while you are inside it, your mind and soul return to your body. Remove the Drink tracker now.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
