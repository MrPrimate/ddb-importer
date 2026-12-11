import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { activityActivation, activityDuration, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Cube of Teleportation (The Griffon's Saddlebag: Book Two): 3 charges regaining 1d3 at dawn. Holding
 * a face against a permanent teleportation circle for 1 hour (as if concentrating) records its sigil
 * sequence. Focusing for 1 minute with a recorded face down spends a charge for teleportation circle
 * (the cast). Once per dawn, the stamp side applies the cube's own sigil as a destination-only circle
 * for 1 hour after a minute's focus; an action and a charge generate a new sigil and give that use
 * back (restore the Stamp's use by hand).
 */
export default class CubeOfTeleportation extends DDBEnricherData {

  static STAMP = "Stamp a Destination Circle";

  override get activity(): IDDBActivityData {
    return {
      name: "Record a Sigil",
      activationType: "hour",
      activationValue: 1,
      activationCondition: "Hold a flat side of the cube against a permanent teleportation circle and focus on it for 1 hour, as if concentrating on a spell: its sigil sequence replaces the one on that face",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(CubeOfTeleportation.STAMP, {
        activationType: "minute",
        period: "dawn",
        condition: "Hold the stamp side on the ground and focus on it for 1 minute, as if concentrating on a spell: a 10-foot-diameter circle with the cube's unique sigil, usable only as a destination",
        range: feetRange("5"),
        duration: activityDuration({ units: "hour", value: "1" }),
      }),
      itemFeature("Generate a New Sigil", {
        activationType: "action",
        charges: "1",
        condition: "The cube generates a new unique sigil sequence, and the Stamp regains its use (restore it by hand)",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Teleportation Circle", charges: 1 }]);
    setItemCastDetails(this.data, {
      "Teleportation Circle": {
        activation: activityActivation({
          type: "minute",
          value: 1,
          condition: "Hold a recorded face down on the ground and focus on it for 1 minute, as if concentrating on a spell: the circle forms below it using that face's sigil",
        }),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
