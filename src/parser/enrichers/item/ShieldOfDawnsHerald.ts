import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Shield of Dawn's Herald (Book of Ebon Tides): 3 charges regaining 1d3 at dawn. A charge projects a
 * beam of light 120 feet long and 10 feet wide for up to 1 minute (concentration) in which creatures
 * appear in their true forms, and undead in the beam take 1d6 radiant each round (the parsed damage,
 * now its own free activity).
 */
export default class ShieldOfDawnsHerald extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Herald's Beam",
      activationType: "action",
      activationCondition: "Creatures in the beam appear in their true form: shapeshifters unshifted, and illusions fail to disguise their users",
      overrideActivation: true,
      // a character import has no parsed pool, so the parse adds no use to spend
      addItemConsume: true,
      rangeSelf: true,
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          template: templatePatch({ count: "", contiguous: false, stationary: false, type: "line", size: "120", width: "10", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Burning Dawn", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Each round an undead remains in the beam",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["radiant"] })],
        range: feetRange("120"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
