import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Hearthstone (World of Warcraft): activating the stone takes 1 minute and a Magic action and
 * teleports you to within 30 feet of the destination you set; DDB's parse placed a 30-foot area.
 * Setting the destination (at an inn) is a Magic action. One Hearthstone doesn't count against your
 * Attunement limit: by hand.
 */
export default class Hearthstone extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Teleport",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Activating the stone takes 1 minute and a Magic action: you appear in an unoccupied space within 30 feet of the destination you previously set",
      overrideActivation: true,
      noTemplate: true,
      targetType: "self",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Set Destination", {
        activationType: "action",
        condition: "While you are at an inn (or another location at the DM's discretion): it becomes the stone's destination until you change it",
      }),
    ];
  }

}
