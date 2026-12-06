import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A worn or held item's single action whose parse picked up a stray area from a distance in its text
 * ("within 10 feet of you"): a utility on yourself, or on a spot within `range` feet, with no
 * template, as the text describes. Subclasses name the activity and its activation.
 */
export default abstract class _SimpleUtility extends DDBEnricherData {

  abstract get utilityName(): string;

  abstract get utilityActivation(): { type: TActivationCost; condition: string };

  /** The distance to the thing the action affects, or null for yourself. */
  get utilityRange(): string | null {
    return null;
  }

  get utilityDuration(): I5eActivityDuration {
    return { value: "", units: "inst", special: "", override: true } as I5eActivityDuration;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    const range = this.utilityRange;
    return {
      name: this.utilityName,
      activationType: this.utilityActivation.type,
      activationCondition: this.utilityActivation.condition,
      overrideActivation: true,
      noTemplate: true,
      overrideTarget: true,
      ...(range ? { targetType: "object" } : { targetType: "self", rangeSelf: true }),
      data: {
        ...(range ? { range: { value: range, units: "ft", special: "", override: true } } : {}),
        duration: this.utilityDuration,
      } as Partial<I5eActivity>,
    };
  }

}
