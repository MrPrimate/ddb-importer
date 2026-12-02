import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Robot Controller (Quests from the Infinite Staircase): a full energy cell gives 3 charges (DDB had 1),
 * kept spent across a re-import; a new cell is installed by hand. As an action, 1 charge: Control (one
 * Construct of your choice within 60 feet, DC 15 Wisdom or Charmed for 1 minute, obeying you and
 * talking through the device; it repeats the save when it takes damage) or Disrupt (Constructs of your
 * choice within 30 feet, DC 15 Wisdom or Incapacitated for 1 minute, repeating the save at the end of
 * each of their turns: a midi OverTime save). The parse shared Control's Charmed with Disrupt and
 * charged nothing for it.
 */
export default class RobotController extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "3"),
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        const charge = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
        for (const activity of Object.values(activities)) {
          if (activity.name === "Control") {
            foundry.utils.setProperty(activity, "target", {
              override: true,
              prompt: true,
              affects: { count: "1", type: "creature", choice: false, special: "A Construct" },
              template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
            });
            activity.range = { value: "60", units: "ft", special: "", override: true } as I5eActivity["range"];
          } else if (activity.name === "Disrupt") {
            foundry.utils.setProperty(activity, "target", {
              override: true,
              prompt: true,
              affects: { count: "", type: "creature", choice: true, special: "Constructs of your choice" },
              template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
            });
            activity.range = { value: null, units: "self", special: "", override: true } as I5eActivity["range"];
          } else {
            continue;
          }
          foundry.utils.setProperty(activity, "consumption.targets", charge);
        }
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Robot Controller: Controlled",
        activityMatch: "Control",
        statuses: ["Charmed"],
        options: { transfer: false, durationSeconds: 60, description: "Charmed: obeys the controller's verbal commands and communicates through the device. Repeat the save whenever you take damage, ending the effect on a success." },
      },
      {
        name: "Robot Controller: Disrupted",
        activityMatch: "Disrupt",
        statuses: ["Incapacitated"],
        options: { transfer: false, durationSeconds: 60, description: "Incapacitated. Repeat the DC 15 Wisdom save at the end of each of your turns, ending the effect on a success." },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: 15 }),
        ],
      },
    ];
  }

}
