import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Blade of the Medusa (Lost Laboratory of Kwalish), one record per sword: on a 20 on the attack
 * roll the creature makes a DC 15 Constitution save or is restrained, then repeats the save at the
 * end of each of its turns; three successes end it and three failures petrify it for 1 hour. The
 * curse turns a 1 on the attack roll on you. The saves are three activities: the natural 20, the
 * cursed natural 1 (on yourself), and the petrification once three saves have failed. The save
 * tally is kept by hand.
 */
export default class BladeOfTheMedusa extends DDBEnricherData {

  static GAZE = "Medusa's Gaze";

  static CURSE = "Curse: Medusa's Gaze";

  static STONE = "Turned to Stone";

  // the parse reads a duration from the property text onto the weapon attack
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: instantDuration() } };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const save = { ability: ["con"], formula: "15" };
    return [
      itemProperty(BladeOfTheMedusa.GAZE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on an attack roll against a creature; it is immune if immune to the weapon's damage type, not made of flesh, or has legendary actions",
        save,
        range: { value: "5", units: "ft" },
        data: { duration: { value: "", units: "spec", special: "Until three saves succeed or three fail", override: true } },
      }),
      itemProperty(BladeOfTheMedusa.CURSE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "While cursed, you roll a 1 on an attack roll with this weapon",
        save,
        selfTarget: true,
        data: { duration: { value: "", units: "spec", special: "Until three saves succeed or three fail", override: true } },
      }),
      itemActivity(BladeOfTheMedusa.STONE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "The restrained creature fails its third save; remove its Medusa's Gaze: Restrained effect",
        noeffect: false,
        data: {
          duration: { value: "1", units: "hour", special: "", override: true },
          target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: {} },
          range: { value: null, units: "spec", special: "The restrained creature", override: true },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const repeat = "Repeats the DC 15 Constitution save at the end of each of its turns: three successes end the effect, and three failures turn it to stone for 1 hour.";
    return [
      {
        name: "Medusa's Gaze: Restrained",
        activitiesMatch: [BladeOfTheMedusa.GAZE, BladeOfTheMedusa.CURSE],
        statuses: ["Restrained"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: repeat },
      },
      {
        name: "Medusa's Gaze: Petrified",
        activityMatch: BladeOfTheMedusa.STONE,
        statuses: ["Petrified"],
        options: { transfer: false, durationSeconds: 3600, expiry: null },
      },
    ];
  }

}
