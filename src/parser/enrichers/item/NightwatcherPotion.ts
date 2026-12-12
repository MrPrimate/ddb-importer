import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonPotion from "./_CrookedMoonPotion";

/**
 * Nightwatcher Potion (The Crooked Moon Part One): Darkvision 120 feet for 24 hours, 72 with
 * Heightened Potency, and no need to sleep. DDB's darkvision effect has no duration, so it is
 * replaced by one effect per potency.
 */
export default class NightwatcherPotion extends CrookedMoonPotion {

  override get chooseDrinkEffect(): boolean {
    return true;
  }

  get drinkDuration(): { value: string; units: TDurationUnit } {
    return { value: "24", units: "hour" };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const description = "Darkvision out to 120 feet. You don't need to sleep, and you can remain conscious throughout a Long Rest.";
    return [
      { name: "Nightwatcher", hours: 24, description },
      { name: "Nightwatcher (Heightened Potency)", hours: 72, description },
    ].map(({ name, hours, description }) => ({
      name,
      activityMatch: "Drink",
      options: {
        transfer: false,
        durationSeconds: hours * 3600,
        description,
      },
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("120", 20, "system.attributes.senses.ranges.darkvision")],
    }));
  }

}
