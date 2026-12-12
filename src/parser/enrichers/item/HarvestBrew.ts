import CrookedMoonPotion from "./_CrookedMoonPotion";

/**
 * Harvest Brew (The Crooked Moon Part One): a day's nourishment, then for an hour each healing you
 * receive adds your Proficiency Bonus (half your level, minimum 2, with Heightened Potency). dnd5e
 * has no bonus to healing received, so the effects describe it to add by hand; DDB's Drink lasted a
 * day.
 */
export default class HarvestBrew extends CrookedMoonPotion {

  get drinkDuration(): { value: string; units: TDurationUnit } {
    return { value: "1", units: "hour" };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Harvest Brew",
        activityMatch: "Drink",
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "When you regain Hit Points, you regain additional Hit Points equal to your Proficiency Bonus (Heightened Potency: half your level, minimum 2).",
        },
      },
    ];
  }

}
