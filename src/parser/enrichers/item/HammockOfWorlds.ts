import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Hammock of Worlds and the Lesser Hammock of Worlds (Journeys through the Radiant Citadel): unfolded
 * as an action on a solid surface, a two-way portal opens (to the Ghost Orchid Tepui or the Drought
 * Elder; the lesser one where the DM decides, or reliably the Tepui); closing it is another action;
 * after opening a portal it can't again for 1d8 hours (a roll; no dnd5e period counts hours). The
 * full hammock works only for a Green Doctor. The parse took the hours as the activity's duration.
 */
export default class HammockOfWorlds extends DDBEnricherData {

  get isLesser(): boolean {
    return (this.ddbParser?.originalName ?? this.name).startsWith("Lesser");
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Open Portal",
      activationType: "action",
      activationCondition: this.isLesser
        ? "Unfold it on a solid surface: a two-way portal to a world the DM chooses, or always to the Ghost Orchid Tepui; roll the hours until it can open another"
        : "Only a Green Doctor; unfold it on a solid surface: a two-way portal to the Ghost Orchid Tepui (Feywild) or the Drought Elder (Far Realm); roll the hours until it can open another",
      noConsumeTargets: true,
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: { value: "", units: "spec", special: "Until closed", override: true },
        roll: { prompt: false, visible: true, formula: "1d8", name: "Hours Until Another Portal" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Close Portal", {
        activationType: "action",
        condition: "Take hold of the edges of the cloth and fold it up",
      }),
    ];
  }

}
