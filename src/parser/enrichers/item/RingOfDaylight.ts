import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ring of Daylight (Book of Ebon Tides): 3 charges regaining 1d3 at dawn. A charge and the command word
 * make the ring shed bright light in a 60-foot radius and dim light 60 feet beyond for 1 hour (a token
 * light on you), dispelling any overlapping darkness from a spell of 3rd level or lower; covering the
 * ring hand blocks it. Attacks made while wearing it deal radiant damage instead of their normal type:
 * an AC5e type override on the attacks' own damage (dnd5e alone cannot convert it).
 */
export default class RingOfDaylight extends DDBEnricherData {

  static LIGHT = "Daylight Ring";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: RingOfDaylight.LIGHT,
      activationType: "action",
      activationCondition: "Speak the command word; overlapping darkness from a spell of 3rd level or lower is dispelled, and covering the ring hand blocks the light",
      overrideActivation: true,
      // a character import has no parsed pool, so the parse adds no use to spend
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of Daylight: Light",
        activityMatch: RingOfDaylight.LIGHT,
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Bright light in a 60-foot radius and dim light for an additional 60 feet.",
        },
        tokenChanges: [
          helper.upgradeChange("60", 20, "token.light.bright"),
          helper.upgradeChange("120", 20, "token.light.dim"),
        ],
      },
      {
        name: "Ring of Daylight: Radiant Attacks",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("override=radiant; mwak || rwak || msak || rsak", 20, "flags.automated-conditions-5e.damage.typeOverride"),
        ],
        options: {
          transfer: true,
          description: "Melee and ranged attacks you make while wearing the ring deal radiant damage rather than their normal type.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
