import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Thessaltoxin (Infernal Machine Rebuild): a DC 15 Constitution save or the creature takes a new
 * form as if polymorphed, until the end of its next long rest. The parser read "the last 24 hours"
 * (which creatures it can become) as the duration. The form is the DM's choice, so the failed save
 * applies a Transformed marker that ends at the target's long rest, for tracking.
 */
export default class Thessaltoxin extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: specialDuration("Until the end of the target's next long rest"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Thessaltoxin: Transformed",
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "longRest",
          description: "Transformed as if by the polymorph spell into a random beast or a creature seen within the last 24 hours (DM's choice), until the end of your next long rest. Not ended by dispel magic or remove curse; greater restoration restores your form.",
        },
      },
    ];
  }

}
