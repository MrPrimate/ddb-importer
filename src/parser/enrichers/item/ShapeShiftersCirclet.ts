import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Shape-Shifter's Circlet (The Griffon's Saddlebag: Book One): spending 1 minute massaging your ears,
 * forehead or temples reshapes your ears, grows horns or antlers, or changes your eyes, one at a time,
 * until dismissed as a Bonus Action, you remove the circlet, or you fall Unconscious (Reshape Features,
 * DDB's utility given its 1-minute activation). No senses or abilities come with it.
 */
export default class ShapeShiftersCirclet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Reshape Features",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Cover or replace your ears with another creature's, grow horns or antlers, or change your eyes. One effect at a time; dismiss it as a Bonus Action",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      data: {
        duration: specialDuration("Until dismissed, you remove the circlet, or you have the Unconscious condition"),
      } as Partial<I5eActivity>,
    };
  }

}
