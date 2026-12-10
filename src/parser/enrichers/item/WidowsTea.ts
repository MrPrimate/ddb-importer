import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Widow's Tea (The Griffon's Saddlebag: Book Two): the hag spirit in the teapot corrupts the first
 * cup it pours. The first creature to drink it makes a DC 15 Constitution save: 4d6 poison damage and
 * Paralyzed for 1 minute on a failure (repeating the save at the end of each of its turns, a midi
 * OverTime save), half damage and no paralysis on a success. Usable once every 5 days: 5 uses
 * regaining one a day, all spent by a use.
 */
export default class WidowsTea extends DDBEnricherData {

  static NAME = "Corrupted Cup";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: WidowsTea.NAME,
      activationType: "special",
      activationCondition: "The first creature to drink the first cup of tea the teapot pours into one of its teacups",
      addItemConsume: true,
      itemConsumeValue: "@item.uses.max",
      data: {
        range: { override: true, value: null, units: "spec", special: "The creature that drinks the cup" },
        duration: activityDuration({ units: "minute", value: "1" }),
        damage: { onSave: "half" },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Widow's Tea: Paralyzed",
      activityMatch: WidowsTea.NAME,
      statuses: ["Paralyzed"],
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: 15 }),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Paralyzed for 1 minute. At the end of each of its turns, the creature repeats the DC 15 Constitution saving throw, ending the effect on a success.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "day", type: "formula", formula: "1" }]);
  }

}
