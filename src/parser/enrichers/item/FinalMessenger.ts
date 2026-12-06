import _SimpleUtility from "./_SimpleUtility";
import { itemFeature } from "./_ItemActivities";

/**
 * Final Messenger (Exploring Eberron), a homunculus a warforged carries in its body. The item is the
 * creature (its statistics are in the text, not a DDB stat block), so there is no summon: Release is
 * a Bonus Action that sends it off with its stored data, Integrate (a Magic action) attaches it, and
 * Review Data (a Magic action) reads or changes the four stored data points. DDB's parse made one
 * Magic action lasting a turn.
 */
export default class FinalMessenger extends _SimpleUtility {

  get utilityName(): string {
    return "Release";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return {
      type: "bonus",
      condition: "The messenger flies to its stored destination and seeks its target individual, or the nearest warforged if no target is set. Detached, it stays active for 8 hours, then falls Unconscious until a Short or Long Rest attached to a warforged. If you drop to 0 Hit Points it detaches on its own, keeping its message but replacing its stored image with the last thing you saw, and immediately seeks its target",
    };
  }

  override get utilityDuration(): I5eActivityDuration {
    return { value: "8", units: "hour", special: "", override: true } as I5eActivityDuration;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Integrate", {
        activationType: "action",
        condition: "You are a warforged: integrate the messenger into your body, where it can't be targeted by attacks. Only one messenger can be attached at a time",
      }),
      itemFeature("Review Data", {
        activationType: "action",
        condition: "While it is attached to you: review and change its destination, target individual, image (recorded through your eyes) and message of up to 25 words",
      }),
    ];
  }

}
