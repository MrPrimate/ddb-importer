import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration, specialDuration } from "../data/ActivityShapes";

/**
 * Wyrmreaver Gauntlets (Bigby Presents: Glory of the Giants): your Unarmed Strikes deal an extra
 * 1d6 force on a hit (a damage rule bonus on the Unarmed Strike's identifier or an unarmed attack). Whenever you
 * finish a long rest, choose acid, cold, fire, lightning or poison: resistance to it until your
 * next long rest (one effect per type). Invoking the runes, a bonus action once per dawn, summons
 * spectral fists for 1 minute (until you are incapacitated): Unarmed Strikes on your turn reach 30
 * feet (by hand), and an opportunity attack hit with one forces a Strength save (8 + your
 * proficiency bonus + Strength modifier) or Prone (the parsed save, retimed).
 * The once-per-dawn invocation spends the item's use, kept spent across a re-import.
 */
export default class WyrmreaverGauntlets extends DDBEnricherData {

  static TYPES = ["acid", "cold", "fire", "lightning", "poison"];

  static CHOOSE = "Choose Resistance";

  static INVOKE = "Invoke the Runes";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(WyrmreaverGauntlets.CHOOSE, {
        activationType: "longRest",
        condition: "Whenever you finish a long rest: apply one resistance",
        duration: specialDuration("Until you finish another long rest"),
        effects: true,
      }),
      itemFeature(WyrmreaverGauntlets.INVOKE, {
        activationType: "bonus",
        condition: "Spectral fists: Unarmed Strikes you make on your turn have a reach of 30 feet; they end early if you are incapacitated",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Wyrmreaver Gauntlets",
        changes: [helper.ruleBonusChange("damage", "1d6[force]", {
          // the Unarmed Strike item, or an unarmed attack another feature makes (Elemental Strike)
          conditions: [{ o: "OR", v: [{ k: "item.identifier", o: "exact", v: "unarmed-strike" }, helper.UNARMED_FILTER] }],
        })],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Your Unarmed Strikes deal an extra 1d6 force damage on a hit." },
      },
      ...WyrmreaverGauntlets.TYPES.map((type) => ({
        name: `Wyrmreaver Gauntlets: ${utils.capitalize(type)} Resistance`,
        activityMatch: WyrmreaverGauntlets.CHOOSE,
        changes: [helper.damageResistanceChange(type)],
        options: { transfer: false, durationSeconds: null, expiry: "longRest" as const, description: `Resistance to ${type} damage until you finish another long rest.` },
      })),
      {
        name: "Wyrmreaver Gauntlets: Spectral Fists",
        activityMatch: WyrmreaverGauntlets.INVOKE,
        options: { transfer: false, durationSeconds: 60, description: "Unarmed Strikes you make on your turn have a reach of 30 feet. An opportunity attack hit with one forces the Spectral Shove save." },
      },
      {
        name: "Wyrmreaver Gauntlets: Prone",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Spectral Shove";
          activity.activation = { type: "special", value: null, condition: "While the spectral fists last: you hit a creature with an opportunity attack made with your Unarmed Strike", override: true } as I5eActivity["activation"];
          // the 30-foot reach is on your turn only; an opportunity attack is at normal reach
          activity.range = { value: "5", units: "ft", special: "", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "consumption.targets", []);
          foundry.utils.setProperty(activity, "damage.parts", []);
          // the parser's own save is not hidden on an unattuned item, as the enricher's activities are
          foundry.utils.setProperty(activity, "visibility.requireMagic", true);
          foundry.utils.setProperty(activity, "duration", instantDuration());
        }
      },
    };
  }

}
