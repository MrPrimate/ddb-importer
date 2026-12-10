import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Meditative Trance (Obojima: Tales from the Tall Grass): your next Short Rest after drinking grants
 * the benefits of a Long Rest, even if you had one in the past 24 hours. Drinking applies an effect
 * that dnd5e deletes when a rest ends (the parse read the 24 hours as its duration); the GM grants
 * the Long Rest's benefits by hand at the end of that Short Rest. dnd5e has no Short-Rest-only
 * expiry, so a Long Rest taken first deletes it too, and the description says to apply it again.
 */
export default class MeditativeTrance extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Your next Short Rest grants the benefits of a Long Rest: it still takes a Short Rest's time, and the GM grants the Long Rest's benefits at its end",
      data: {
        duration: specialDuration("Until your next Short Rest"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Meditative Trance",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "shortRest",
          description: "Your next Short Rest grants the benefits of a Long Rest, even if you finished a Long Rest in the past 24 hours. The rest still takes a Short Rest's time; at its end the GM grants a Long Rest's benefits (for example by running a Long Rest with no time passing). The effect ends when that rest does; dnd5e also removes it on a Long Rest, so if you take one first, apply it again from the card.",
        },
      },
    ];
  }

}
