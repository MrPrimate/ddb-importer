import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName } from "./_ItemActivities";
import { itemUsesTarget } from "../data/ActivityShapes";

/**
 * Hourglass of Slumber (The Griffon's Saddlebag: Book Two): 3 charges, 1d3 back at dusk (DDB's).
 * Turning it over casts sleep at 3rd level for 1 charge, a level higher per further charge (DDB's
 * cast, given consumption scaling). The sleep lasts until the 1-minute timer runs out or the glass
 * is stopped or flipped; a damaged sleeper wakes on a Constitution save (DC 20 minus half the damage,
 * minimum 10), and wakes anyway after 3 failures: text, as is DDB's utility, which is dropped.
 */
export default class HourglassOfSlumber extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const activities = (this.data.system?.activities ?? {}) as Record<string, I5eActivity>;
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type !== "cast") {
        delete activities[id];
        continue;
      }
      if (itemCastSpellName(activity) !== "Sleep") continue;
      // dnd5e counts a linked cast's scaling from the spell's own 1st level, so the 3rd-level cast
      // already scales by 2: -1 + 2 = 1 charge at 3rd level, up to all 3 at 5th
      foundry.utils.setProperty(activity, "consumption.targets", [
        itemUsesTarget("-1", "", { scalingMode: "amount", scalingFormula: "1" }),
      ]);
      foundry.utils.setProperty(activity, "consumption.scaling", { allowed: true, max: "3" });
      foundry.utils.setProperty(activity, "spell.level", 3);
      foundry.utils.setProperty(activity, "activation", {
        type: "action",
        value: 1,
        condition: "Turn the hourglass over. The spell lasts until its 1-minute timer ends, it is stopped, or it is flipped again. A sleeping creature that takes damage makes a Constitution save (DC 20 minus half the damage, minimum 10), waking on a success; after 3 failed saves it wakes automatically",
        override: true,
      });
    }
  }

}
