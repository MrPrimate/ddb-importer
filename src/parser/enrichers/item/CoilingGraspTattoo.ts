import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Coiling Grasp Tattoo (Tasha's Cauldron of Everything): as an action, inky tendrils reach a creature
 * within 15 feet, which makes a DC 14 Strength save or takes 3d6 force damage and is Grappled. As the
 * official copy: the save applies Grappled; the creature's escape check is its own (DC 14 Strength
 * (Athletics) or Dexterity (Acrobatics), in the condition).
 */
export default class CoilingGraspTattoo extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Grasping Tendrils",
      activationType: "action",
      activationCondition: "The creature escapes with a DC 14 Strength (Athletics) or Dexterity (Acrobatics) check as an action; the grapple ends beyond 15 feet",
      data: {
        damage: damagePatch({ onSave: "none" }),
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Coiling Grasp Tattoo: Grappled",
        statuses: ["Grappled"],
        activityMatch: "Grasping Tendrils",
        options: { transfer: false },
      },
    ];
  }

}
