import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { activityActivation, reactionActivation } from "../data/ActivityShapes";

/**
 * Storm's Eye Shield: thunderwave as a reaction to hostile lightning damage, once per dawn (the
 * parse reads that), and augury from a 1-minute ritual with the shield flat on the ground. The
 * augury property returns only after an hour in the presence of another thunderstorm, which no
 * dnd5e period covers, so that cast has one use restored by hand, kept across a re-import.
 */
export default class StormsEyeShield extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastManualUse(this.data, ["Augury"]);
    setItemCastDetails(this.data, {
      Thunderwave: {
        activation: reactionActivation("When you take lightning damage from a hostile source while holding the shield"),
      },
      Augury: {
        activation: activityActivation({
          type: "minute",
          value: 1,
          condition: "A ritual with the shield flat on the ground; restore the use after an hour in the presence of another thunderstorm",
        }),
      },
    });
  }

}
