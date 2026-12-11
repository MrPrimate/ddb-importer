import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Wayfinder Sphere (The Griffon's Saddlebag: Book Two): tapping it twice (an action, Activate or
 * Deactivate, in place of DDB's 30-foot area and 2 days) starts or stops it recording what it can see
 * within 100 feet (darkvision 100 feet). Within 30 feet, command words show a recorded map in a
 * 5-foot sphere (Display Map, no action stated), raise it to hover and follow you (Hover, an action),
 * or send it to guide you to a recorded place within 1 mile (Guide, an action).
 */
export default class WayfinderSphere extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Activate or Deactivate",
      activationType: "action",
      activationCondition: "Tap the orb twice. Active, it records basic details of the space it can see within 100 feet (darkvision 100 feet, not through heavy obscurement or illusions)",
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      data: {
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
        duration: specialDuration("Until you tap it twice again"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Display Map", {
        condition: "Within 30 feet of the active orb, speak its first command word and describe a mapped location: an illusory map in a 5-foot sphere centered on the orb, which you can rotate, move and scale (25-foot to 1-mile radius) by gesture within 5 feet of it. Speak the word again to end it",
        range: { value: "30", units: "ft" },
        duration: { value: "", units: "spec", special: "Until you speak the command word again" },
      }),
      itemFeature("Hover", {
        activationType: "action",
        condition: "Within 30 feet, speak the second command word: the orb floats up to 5 feet off the ground until grasped, following within 30 feet of you by the shortest route; if prevented from moving, it sinks to the ground and deactivates",
        range: { value: "30", units: "ft" },
        duration: { value: "", units: "spec", special: "Until a creature grasps it" },
      }),
      itemFeature("Guide", {
        activationType: "action",
        condition: "Within 30 feet of the floating orb, speak the third command word and a recorded location within 1 mile: it floats up to 10 feet ahead of you, guiding you there, then follows you again",
        range: { value: "30", units: "ft" },
        duration: { value: "", units: "spec", special: "Until you reach the destination or speak the command word again" },
      }),
    ];
  }

}
