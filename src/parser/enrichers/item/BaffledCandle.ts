import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Baffled Candle (Obojima: Tales from the Tall Grass): while it is lit, the creature holding it is
 * Invisible. It burns for 1d4 + 3 minutes (rolled on the activity, a rolled length the activity's
 * duration can't hold) and is destroyed when it burns down.
 */
export default class BaffledCandle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Light the Candle",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("1d4 + 3 minutes, while you hold the lit candle"),
        roll: { formula: "1d4 + 3", name: "Minutes of Burning", prompt: false, visible: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Baffled Candle",
        statuses: ["Invisible"],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Invisible while you hold the lit candle. It burns for the rolled number of minutes, then is destroyed: delete this effect then, or when you let go of it.",
        },
      },
    ];
  }

}
