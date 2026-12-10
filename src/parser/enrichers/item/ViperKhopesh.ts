import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Viper Khopesh (The Griffon's Saddlebag: Book Two): an extra 1d6 poison on a hit (DDB's). When you
 * roll a 20 on an attack with it against a Large or smaller creature, the creature makes a DC 15
 * Constitution save, taking 2d6 poison and being poisoned and incapacitated until the start of your
 * next turn on a failure, or half the damage on a success (Viper's Bite, DDB's save).
 */
export default class ViperKhopesh extends DDBEnricherData {

  static BITE = "Viper's Bite";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Viper Khopesh: Poisoned",
        // effects link before the rename below, so by the parsed save's name
        activityMatch: "Save",
        statuses: ["Poisoned", "Incapacitated"],
        // incapacitated only while poisoned so: a creature immune to Poisoned takes neither
        data: {
          system: {
            conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } }),
          },
        },
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Poisoned until the start of the khopesh wielder's next turn, and incapacitated while poisoned in this way. Remove this whole effect if the poison ends early. Immunity to the Poisoned condition granted by another effect is not detected: remove this effect by hand then.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = ViperKhopesh.BITE;
          foundry.utils.setProperty(activity, "activation", { type: "special", value: null, condition: "You roll a 20 on an attack roll with the khopesh against a Large or smaller creature", override: true });
          foundry.utils.setProperty(activity, "range", { value: null, units: "spec", special: "The creature hit", override: true });
          foundry.utils.setProperty(activity, "target.override", true);
          foundry.utils.setProperty(activity, "target.affects", { type: "creature", count: "1", choice: false, special: "" });
          foundry.utils.setProperty(activity, "duration", instantDuration());
          foundry.utils.setProperty(activity, "damage.onSave", "half");
          foundry.utils.setProperty(activity, "damage.critical.allow", false);
          // midi would otherwise run the bite after every hit, not only on a 20
          foundry.utils.setProperty(activity, "midiProperties", { ...activity.midiProperties, otherActivityCompatible: false });
        }
      },
    };
  }

}
