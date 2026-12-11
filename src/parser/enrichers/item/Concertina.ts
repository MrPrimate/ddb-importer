import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemProperty } from "./_ItemActivities";
import { activityDuration, activityTemplate, specialRange } from "../data/ActivityShapes";

/**
 * Concertina: once per dawn (DDB's item use), an action while playing freezes an area of mist or
 * water up to 30 feet across and 6 inches deep. Each creature touching the floor makes a DC 20
 * Dexterity save or is restrained by the ice, which melts in an hour; a restrained creature frees
 * itself or another within its reach with an action and a DC 20 Strength (Athletics) check. The
 * parser builds the save against one creature at touch range; it is Flash Freeze, on the area.
 */
export default class Concertina extends DDBEnricherData {

  static FREEZE = "Flash Freeze";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(Concertina.FREEZE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "20" },
        activationType: "action",
        condition: "While playing the concertina: an area of mist or water up to 30 feet in diameter freezes solid; each creature touching the floor",
        template: activityTemplate({ type: "cylinder", size: "15", height: "0.5" }),
        range: specialRange(""),
        charges: "1",
        data: { duration: activityDuration({ units: "hour", value: "1" }) },
      }),
      itemCheck("Break Free", {
        ability: "str",
        skill: "ath",
        dc: "20",
        condition: "A creature restrained by the ice frees itself or another creature within its reach",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Concertina: Restrained",
        activityMatch: Concertina.FREEZE,
        statuses: ["Restrained"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Restrained by the ice until freed with a DC 20 Strength (Athletics) check, or until it melts in an hour.",
        },
      },
    ];
  }

}
