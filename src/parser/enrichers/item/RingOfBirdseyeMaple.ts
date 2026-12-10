import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ring of Birdseye Maple (Heliana's Guide to Monster Hunting: Part 2): DDB's 5 charges (1d4 + 1 at
 * dawn) stand. Grow an Eye spends one while you touch a plant or wooden surface: an eye on it within
 * 60 feet for up to an hour, seeing with 60-foot darkvision while you stay touching it (you are blinded
 * to your own senses), Stealth +8, AC 10 and 5 hit points, its damage dealt to you as psychic. DDB's
 * parse placed a 60-foot area. Eyesoar, while attuned, keeps the eye after you let go and lets you look
 * through it within 300 feet and move it 30 feet along the surface, each an action.
 */
export default class RingOfBirdseyeMaple extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Grow an Eye",
      activationType: "special",
      activationCondition: "While touching a plant or wooden surface: the eye grows anywhere on it within range. While you look through it you are blinded to your own senses; damage to the eye (AC 10, 5 hit points, Stealth +8) you also take as psychic damage",
      overrideActivation: true,
      targetType: "self",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "1", special: "Or until you stop touching the plant or surface (attuned, until you grow another eye)" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const eyesoar = itemFeature("Eyesoar", {
      activationType: "action",
      condition: "While attuned and the eye is within 300 feet: look through the eye; while looking, use your action to move it up to 30 feet along the plant or surface",
      range: { value: "300", units: "ft" },
    });
    foundry.utils.setProperty(eyesoar, "overrides.data.visibility.requireAttunement", true);
    return [eyesoar];
  }

}
