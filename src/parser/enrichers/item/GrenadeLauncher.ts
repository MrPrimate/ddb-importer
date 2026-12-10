import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Grenade Launcher: propels a grenade from the wielder's inventory, 120 feet in the 2014 book and 1,000
 * feet in the 2024 one, where it explodes in a 20-foot-radius sphere as if thrown. Each grenade has its
 * own activity, which spends one of that grenade (a material target on its identifier, which dnd5e links
 * to the actor's copy), as the official launcher does; with none carried, dnd5e refuses the shot.
 */
export default class GrenadeLauncher extends DDBEnricherData {

  static FRAGMENTATION = "Fire Fragmentation Grenade";

  static SMOKE = "Fire Smoke Grenade";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  /** The identifier DDBItem gives a grenade of this launcher's ruleset, from its DDB name. */
  grenade(kind: "Fragmentation" | "Smoke"): string {
    const name = this.is2014 ? `Grenade, ${kind}` : `${kind} Grenade`;
    return utils.referenceNameString(name.toLowerCase());
  }

  shot(name: string, type: IDDBActivityType, kind: "Fragmentation" | "Smoke", options: Parameters<typeof itemProperty>[2]): IDDBAdditionalActivity {
    const activity = itemProperty(name, type, {
      activationType: "action",
      condition: `Spends one ${kind} Grenade`,
      range: { value: this.is2014 ? "120" : "1000", units: "ft" },
      template: { type: "sphere", size: "20", units: "ft", count: "", contiguous: false },
      ...options,
    });
    activity.overrides = {
      ...activity.overrides,
      additionalConsumptionTargets: [
        { type: "material", target: this.grenade(kind), value: "1", scaling: { mode: "", formula: "" } },
      ],
    };
    return activity;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.shot(GrenadeLauncher.FRAGMENTATION, DDBEnricherData.ACTIVITY_TYPES.SAVE, "Fragmentation", {
        save: { ability: ["dex"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 5, denomination: 6, types: ["piercing"] })],
        onSave: "half",
        data: { duration: instantDuration() },
      }),
      this.shot(GrenadeLauncher.SMOKE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, "Smoke", {
        // the 2014 grenade starts its cloud a round after landing and lasts until wind disperses it
        data: {
          duration: this.is2014
            ? { value: "", units: "spec", special: "From a round after it lands; a moderate wind disperses it in 4 rounds, a strong wind in 1", override: true }
            : { value: "1", units: "minute", special: "", override: true },
        },
      }),
    ];
  }

}
