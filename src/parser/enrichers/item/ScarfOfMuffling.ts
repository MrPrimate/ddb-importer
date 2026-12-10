import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Scarf of Muffling (Obojima: Tales from the Tall Grass): as an action you throw the scarf at a
 * creature within 60 feet, which makes a DC 14 Dexterity save or has its mouth wrapped, unable to
 * speak; a creature can use its action on a DC 14 Strength check to pull it off itself or another
 * creature within reach. Three throws, regained at dawn. The throw targets one creature at 60 feet
 * (the parse placed a 60-foot area around you) and spends one of the three uses; a failed save
 * applies Muffled, and Pull Off the Scarf is the Strength check.
 */
export default class ScarfOfMuffling extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw the Scarf",
      targetType: "creature",
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: specialDuration("Until the scarf is pulled off"),
      } as Partial<I5eActivity>,
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Pull Off the Scarf", {
        ability: "str",
        dc: "14",
        condition: "Pull the scarf off yourself or another creature within your reach",
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Muffled",
        activityMatch: "Throw the Scarf",
        // Silenced is the status midi and AC5e read to stop Verbal spells
        statuses: ["Silenced"],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "The scarf is wrapped around your mouth: you can't speak. A creature can use its action to make a DC 14 Strength check, pulling the scarf off itself or another creature within its reach on a success.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
