import DDBEnricherData from "../data/DDBEnricherData";
import SystemHelpers from "../../../lib/SystemHelpers";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Fluffplum Tonic (Obojima: Tales from the Tall Grass): for the next hour you are under the effects
 * of Feather Fall and weigh no more than 1 pound. The effect takes falling damage away where dnd5e
 * supports falling damage immunity (6.1), as Feather Token does; the descent and weight are by hand.
 */
export default class FluffplumTonic extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fluffplum Tonic",
        changes: SystemHelpers.dnd5eSupports("fallingResistance")
          ? [DDBEnricherData.ChangeHelper.damageImmunityChange("falling")]
          : [],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "You are under the effects of the Feather Fall spell: when you fall, you descend 60 feet per round and take no falling damage. You weigh no more than 1 pound.",
        },
      },
    ];
  }

}
