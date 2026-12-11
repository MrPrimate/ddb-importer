import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, specialRange } from "../data/ActivityShapes";

/**
 * Shield of Blinding (Book of Ebon Tides): its command word makes a creature you can see make a
 * Constitution save or be blinded for 1 minute, repeating the save at the end of each of its turns.
 * The book gives no DC, range or limit, so the save uses your spell save DC and the range is special.
 */
export default class ShieldOfBlinding extends DDBEnricherData {

  static BLIND = "Blinding Flash";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(ShieldOfBlinding.BLIND, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], calculation: "spellcasting" },
        activationType: "action",
        condition: "Speak the command word: a creature you can see within range (the book sets no DC or range); it repeats the save at the end of each of its turns",
        range: specialRange(""),
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shield of Blinding: Blinded",
        activityMatch: ShieldOfBlinding.BLIND,
        statuses: ["blinded"],
        options: { transfer: false, durationSeconds: 60, description: "Blinded for 1 minute; repeat the Constitution save at the end of each of your turns." },
      },
    ];
  }

}
