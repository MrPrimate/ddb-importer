import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, activityTemplate, selfRange, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Spirit Repellent (Obojima: Tales from the Tall Grass): imbibed, or poured on a 1-foot square, it makes
 * the area within 30 feet repulsive to spirits. Each spirit of challenge rating 5 or lower within 30
 * feet of you or the square makes a DC 15 Charisma save or is teleported 35 feet away and can't
 * willingly move back within range for 1 minute; one entering the range saves then. Drink is the save
 * around you and Pour the save around the square (the parse targeted a touched creature); a failed save
 * applies Repelled, the teleport by hand.
 */
export default class SpiritRepellent extends DDBEnricherData {

  static POUR = "Pour";

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      overrideTarget: true,
      activationCondition: "Each spirit of challenge rating 5 or lower within 30 feet of you; one that moves within range later saves then",
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each spirit of challenge rating 5 or lower",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(SpiritRepellent.POUR, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Pour it on a 1-foot square: each spirit of challenge rating 5 or lower within 30 feet of the square; one that moves within range later saves then",
        save: { ability: ["cha"], dc: "15" },
        template: activityTemplate({ type: "sphere", size: "30" }),
        range: touchRange(),
        charges: "1",
        data: {
          duration: activityDuration({ units: "minute", value: "1" }),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Repelled by Spirit Repellent",
        activitiesMatch: ["Drink", SpiritRepellent.POUR],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You are teleported to a random unoccupied space 35 feet from the drinker or the square, and can't willingly move to a space within 30 feet of it.",
        },
      },
    ];
  }

}
