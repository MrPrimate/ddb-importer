import DDBEnricherData from "../data/DDBEnricherData";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";

/**
 * Light's Vengeance (World of Warcraft: Icecrown Citadel): +3 (DDB's) and an extra 2d10 radiant
 * against Undead, so the Undead attack keeps the weapon's damage. Repel Undead (Magic action) is
 * DDB's save, now a 30-foot Emanation from you; DDB also built its 4d8 radiant as a second attack,
 * which the save already rolls, so that attack goes.
 */
export default class LightsVengeance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { additionalDamageIncludeBase: true };
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        renameRestrictedAttacks(enricher.data, (restriction) => ((/Repel Undead/i).test(restriction) ? null : "Against Undead"));
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Repel Undead";
          activity.activation = {
            type: "action",
            value: 1,
            condition: "While holding the weapon: each Undead in the Emanation. A Frightened target must use its movement to move as far from you as it can; the effect ends early on a target that takes any damage",
            override: true,
          } as I5eActivity["activation"];
          activity.range = { value: null, units: "self", special: "", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "target", {
            override: true,
            prompt: true,
            affects: { count: "", type: "creature", choice: false, special: "Each Undead in the Emanation" },
            template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
          });
          activity.duration = { value: "1", units: "minute", special: "", override: true } as I5eActivity["duration"];
        }
      },
    };
  }

}
