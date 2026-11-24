import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed save reduces the target's flying speed, if it has one, to 0 for the duration. The cap
 * keeps a creature without a flying speed from gaining one; the safe descent stays text.
 */
export default class Earthbind extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Earthbind",
        options: {
          durationSeconds: 60,
        },
        changes: DDBEnricherData.ChangeHelper.speedCapChanges("0", 50, ["fly"]),
      },
    ];
  }

}
