import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Far Gear (Acquisitions Incorporated, a component of the Orrery of the Wanderer): +1 to Charisma
 * saving throws and Advantage on Intimidation (DDB's modifiers). Aberrant Ally and Unnatural Bane
 * are each once per dawn, so each has its own use and the item keeps none. Aberrant Ally works as
 * conjure celestial without concentration but brings an aberration of challenge rating 4 or lower,
 * the DM's pick, so it stays a utility (1 minute to cast, up to 1 hour). Unnatural Bane casts bane
 * (save DC 15) on any number of creatures within range.
 */
export default class FarGear extends DDBEnricherData {

  static SPELL = "Bane";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = [
      itemFeature("Aberrant Ally", {
        activationType: "minute",
        period: "dawn",
        range: { value: "90", units: "ft" },
        condition: "As conjure celestial without concentration: an aberration of challenge rating 4 or lower of the DM's choice",
        duration: { value: "1", units: "hour" },
      }),
    ];
    if (!shippedItemSpellNames(this).includes(FarGear.SPELL)) {
      activities.push(itemCast(FarGear.SPELL, { perPeriod: "dawn", dc: 15 }));
    }
    return activities;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: [FarGear.SPELL], period: "dawn" });
    // the item parse reads Aberrant Ally's "no concentration required" as Bane's; Bane keeps it
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith(FarGear.SPELL)) continue;
      const ignored = (foundry.utils.getProperty(activity, "spell.properties") ?? []) as string[];
      foundry.utils.setProperty(activity, "spell.properties", ignored.filter((property) => property !== "concentration"));
    }
    setItemCastDetails(data, {
      [FarGear.SPELL]: {
        dc: 15,
        target: { affects: { count: "", type: "creature", choice: true, special: "Any number of creatures within range" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
      },
    });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

}
