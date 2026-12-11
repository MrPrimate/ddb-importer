import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { spellOfTheMark } from "./_SpellsOfTheMark";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Channeling Wand (Exploring Eberron): DDB's 7 charges (1d6 + 1 back at dawn) stand. Cast a Spell of
 * the Mark spends charges equal to the spell's level (consumption scaling, to 5th). Each enhancement
 * is its own activity spending its extra charges: a Bonus Action casting time (2), double duration
 * (1, to 24 hours) and double range (1, Touch becomes 30 feet). Spending the last charge rolls a d20,
 * destroying the wand on a 1. DDB parsed no activity.
 */
export default class ChannelingWand extends DDBEnricherData {

  static enhancement(name: string, charges: string, condition: string): IDDBAdditionalActivity {
    return itemFeature(`Enhance: ${name}`, { condition: `Cast a Spell of the Mark with the wand: ${condition}`, charges });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      spellOfTheMark("Cast a Spell of the Mark", 5, "While holding the wand, cast a spell on your Spells of the Mark list"),
      ChannelingWand.enhancement("Casting Time", "2", "a spell with a casting time of a Magic action is cast as a Bonus Action instead"),
      ChannelingWand.enhancement("Duration", "1", "double the spell's duration, to a maximum of 24 hours"),
      ChannelingWand.enhancement("Range", "1", "double the spell's range; a spell with a range of Touch has a range of 30 feet"),
      itemFeature("Last Charge", {
        condition: "You expend the wand's last charge: on a 1, the wand crumbles into ashes and is destroyed",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      }),
    ];
  }

}
