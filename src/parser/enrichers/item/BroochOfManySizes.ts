import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallbacks, itemFeature, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Brooch of Many Sizes (The Griffon's Saddlebag: Book One): once per dawn (DDB's cast use), turning
 * the dial casts enlarge/reduce on yourself (retargeted here, a fallback for a missing spell).
 * Under it, a bonus action overloads the brooch for a second size step and a second instance of the
 * spell's damage and weight change, no larger than Huge or smaller than Tiny (Overload, its own
 * use, never regained: the brooch rests 7 days, by hand). Returning to your size afterwards leaves
 * you Incapacitated with Speed 0 until the end of your next turn (Overload Backlash).
 */
export default class BroochOfManySizes extends DDBEnricherData {

  static BACKLASH = "Overload Backlash";

  static CAST_ACTIVATION = {
    type: "action" as const,
    value: 1,
    condition: "Turn the dial toward the larger or smaller figure, on yourself only. Not usable for 7 days after the brooch is overloaded",
  };

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const overload = itemFeature("Overload", {
      activationType: "bonus",
      condition: "While under the brooch's enlarge/reduce: your size changes one more category in the same direction (no larger than Huge or smaller than Tiny), and your damage and weight change as if by a second casting. Afterwards none of the brooch's properties work for 7 days (restore the use by hand)",
      duration: { value: "", units: "spec", special: "Until the enlarge/reduce ends" },
    });
    overload.overrides = {
      ...overload.overrides,
      noConsumeTargets: false,
      addActivityConsume: true,
      data: { ...overload.overrides?.data, uses: { spent: 0, max: "1", recovery: [] } },
    };
    return [
      overload,
      ...ownUseCastFallbacks([{ spell: "Enlarge/Reduce", activation: BroochOfManySizes.CAST_ACTIVATION }]),
      itemFeature(BroochOfManySizes.BACKLASH, {
        condition: "When you return to your original size after overloading the brooch",
        duration: { value: "", units: "spec", special: "Until the end of your next turn" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Brooch of Many Sizes: Overload Backlash",
      activityMatch: BroochOfManySizes.BACKLASH,
      statuses: ["Incapacitated"],
      changes: DDBEnricherData.ChangeHelper.speedCapChanges(0),
      options: {
        transfer: false,
        expiry: "sourceEnd",
        description: "Incapacitated with a Speed of 0 until the end of your next turn.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Enlarge/Reduce": {
        activation: BroochOfManySizes.CAST_ACTIVATION,
        range: { value: "", units: "self" },
        target: {
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as Omit<I5eActivityTarget, "override">,
      },
    });
    dropCastFallbacks(this, ["Enlarge/Reduce"]);
  }

}
