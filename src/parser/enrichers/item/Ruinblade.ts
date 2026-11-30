import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Ruinblade (Infernal Machine Rebuild): a +2 greatsword whose hit on an undead creature deals an
 * extra 1d8 force. DDB files the extra die as a "Restriction: (Against undead)" attack, which keeps
 * the weapon's damage here as Sun Blade's does. Blighted Ruin casts blight
 * (DC 15) once per dawn, and Destructive Ruin casts disintegrate on a nonmagical object or a
 * creation of magical force, usable again at dawn seven days later (seven uses regaining one each
 * dawn, all spent by the cast). A live munch ships both casts, spending pooled item uses; they take
 * the same uses and the item keeps none. The curse, the weekly destruction and the sentience are text.
 */
export default class Ruinblade extends DDBEnricherData {

  static BLIGHT = "Blight";

  static DISINTEGRATE = "Disintegrate";

  override get activity(): IDDBActivityData {
    return {
      additionalDamageIncludeBase: true,
    };
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: { spent: 0, max: "", recovery: [] },
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "attack") continue;
          // the parser read "until the next dawn" as the attacks' duration; a fresh object, as the
          // parser's activities share theirs
          activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
        }
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const activities: IDDBAdditionalActivity[] = [];
    if (!shipped.includes(Ruinblade.BLIGHT)) {
      activities.push(itemCast(Ruinblade.BLIGHT, { dc: 15, perPeriod: "dawn" }));
    }
    if (!shipped.includes(Ruinblade.DISINTEGRATE)) {
      activities.push(itemCast(Ruinblade.DISINTEGRATE, { perPeriod: "dawn" }));
    }
    return activities;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: [Ruinblade.BLIGHT], period: "dawn" });
    setItemCastDetails(data, { [Ruinblade.BLIGHT]: { dc: 15 } });
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith(Ruinblade.DISINTEGRATE)) continue;
      activity.uses = { spent: 0, max: "7", recovery: [{ period: "dawn", type: "formula", formula: "1" }] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "7", scaling: { mode: "", formula: "" } },
      ]);
      foundry.utils.setProperty(activity, "target", {
        override: true,
        template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        affects: { count: "1", type: "object", choice: false, special: "A nonmagical object or a creation of magical force" },
        prompt: false,
      });
    }
  }

}
