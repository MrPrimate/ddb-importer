import TurnStartAuraSave from "../Generic/TurnStartAuraSave";
import { activityActivation, attributeTarget } from "../../data/ActivityShapes";

/**
 * "Shimmering Aura (Costs 2 Actions). ... Until the end of the councilor's next turn, it sheds
 * bright light in a 30-foot radius ... Any creature that starts its turn in the bright light must
 * succeed on a DC 17 Constitution saving throw or be blinded": the shared turn-start aura, whose
 * placing utility is the legendary action and spends its cost. The save the region fires spends
 * nothing. The brighter light, and removing the area when it ends, are by hand.
 */
export default class ShimmeringAura extends TurnStartAuraSave {

  get legendaryCost(): number | null {
    const cost = (/\(Costs (\d+) Actions\)/i).exec(this.traitText)?.[1];
    return cost ? Number(cost) : null;
  }

  override get activity(): IDDBActivityData {
    const activity = super.activity;
    if (!this.legendaryCost || !activity.activationType) return activity;
    return { ...activity, noConsumeTargets: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const cost = this.legendaryCost;
    const activities = super.additionalActivities;
    if (!cost || this.builtTrigger) return activities;
    return activities.map((placer) => ({
      ...placer,
      build: {
        ...placer.build,
        activationOverride: activityActivation({ type: "legendary", value: cost }),
      },
      overrides: {
        ...placer.overrides,
        additionalConsumptionTargets: [
          attributeTarget("resources.legact.value", `${cost}`),
        ],
      },
    }));
  }

}
