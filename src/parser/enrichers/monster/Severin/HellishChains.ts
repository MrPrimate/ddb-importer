import OngoingDamage from "../Generic/OngoingDamage";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * The chains restrain the target with no save to avoid them; the Strength save is made at the end
 * of each of its turns to end them. The legendary use is a utility applying the Restrained effect,
 * the turn-start fire damage comes from Ongoing Damage, and the save is its own end-of-turn
 * activity, whose success ends the effect by hand.
 */
export default class HellishChains extends OngoingDamage {

  override get type(): IDDBActivityType | null {
    return this.split ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    return this.split ? { targetType: "creature", targetCount: "1", noTemplate: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = super.additionalActivities;
    const save = this.save();
    if (!this.split || !save) return activities;
    return [
      ...activities,
      this.extra("End of Turn Save", "ddbChainsSave001", "save", {
        generateSave: true,
        saveOverride: save,
        activationOverride: activityActivation({
          type: "turnEnd",
          condition: "At the end of each of its turns, the chained target ends the effect on itself on a success.",
        }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return super.effects.map((effect) => ({
      ...effect,
      name: "Hellish Chains: Restrained",
      activityTypesMatch: ["utility"],
      activityIdsExclude: undefined,
    }));
  }

}
