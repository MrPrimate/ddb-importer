import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Thunderbuss (Bigby Presents: Glory of the Giants): a +1 pistol dealing thunder damage (DDB's)
 * that needs no ammunition and has no loading property (both dropped; DDB's firearm base keeps
 * them). Invoking the rune, a bonus action once per dawn: a 10-foot-radius sphere within 30 feet,
 * DC 14 Constitution save, 3d6 thunder (half on a success) and no reactions until the end of your
 * next turn on a failure (the parsed save, given its area, range and use).
 * The once-per-dawn invocation spends the item's use, kept spent across a re-import.
 */
export default class Thunderbuss extends DDBEnricherData {

  static INVOKE = "Invoke the Rune";

  /** The parse gave the pistol's attack the no-reactions duration. */
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Thunderbuss: No Reactions",
      activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
      options: { transfer: false, expiry: "sourceEnd", description: "Can't take reactions until the end of the Thunderbuss wielder's next turn." },
      midiChanges: [DDBEnricherData.ChangeHelper.midiNoReactionsChange()],
      ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eNoReactionsChange()],
    }];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; ammunition?: { type?: string }; activities?: Record<string, I5eActivity> };
        system.properties = (system.properties ?? []).filter((property) => !["amm", "lod"].includes(property));
        if (system.ammunition) system.ammunition.type = "";
        for (const activity of Object.values(system.activities ?? {})) {
          if (activity.type !== "save") continue;
          activity.name = Thunderbuss.INVOKE;
          activity.activation = { type: "bonus", value: 1, condition: "", override: true } as I5eActivity["activation"];
          activity.range = { value: "30", units: "ft", special: "", override: true } as I5eActivity["range"];
          activity.target = {
            override: true,
            template: { count: "1", contiguous: false, type: "sphere", size: "10", width: "", height: "", units: "ft" },
            affects: { count: "", type: "creature", choice: false, special: "" },
            prompt: true,
          } as I5eActivity["target"];
          foundry.utils.setProperty(activity, "consumption.targets", [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
          foundry.utils.setProperty(activity, "damage.onSave", "half");
          foundry.utils.setProperty(activity, "duration", { value: "", units: "inst", special: "", override: true });
        }
      },
    };
  }

}
