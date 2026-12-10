import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Instrument of Roses and Thorns (The Griffon's Saddlebag: Book Two, attunement by a bard). Giving a
 * Bardic Inspiration die with it can also force another creature within 60 feet that can hear you to
 * make a Charisma save against your spell save DC: on a failure it gains an Enervation die (your
 * Bardic Inspiration die) for 1 minute or until rolled. When a creature with Enervation dice that you
 * can see makes an ability check or attack roll, your reaction rolls any number of them and subtracts
 * the result; a total reduced to 0 or lower also deals 6d6 necrotic. Playing it unattuned calls for
 * a DC 16 Constitution save against 2d6 necrotic. DDB's two saves carry the 6d6 and the 2d6 on the
 * wrong triggers, so every activity is built here.
 */
export default class InstrumentOfRosesAndThorns extends DDBEnricherData {

  static ENERVATE = "Enervate";

  static DIE = "Enervation Die";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  get inspirationDie(): string {
    return `@scale.${this.classIdentifier("Bard")}.inspiration`;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant: Partial<I5eActivity> = { duration: instantDuration() };
    return [
      itemProperty(InstrumentOfRosesAndThorns.ENERVATE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You use the instrument to give a creature a Bardic Inspiration die: another creature within 60 feet of you that can hear you gains an Enervation die on a failed save",
        // the bard's spell save DC: "spellcasting" would follow a multiclass actor's main casting ability
        save: { ability: ["cha"], calculation: "cha" },
        range: { value: "60", units: "ft" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
      itemFeature("Roll Enervation Dice", {
        activationType: "reaction",
        condition: "A creature with Enervation dice that you can see makes an ability check or attack roll: roll any number of its Enervation dice (one reaction: roll this once for each die chosen, and remove the dice rolled) and subtract the total from its roll (before the GM says whether it succeeds). If its total drops to 0 or lower, it also takes the Enervation Backlash damage",
        targetCreature: true,
        rangeSpecial: "A creature you can see",
        roll: { formula: this.inspirationDie, name: "Enervation Die" },
      }),
      itemProperty("Enervation Backlash", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "Your Enervation dice reduce the creature's roll to 0 or lower",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, types: ["necrotic"] })],
        range: { value: null, units: "spec", special: "A creature you can see" },
        noeffect: true,
        data: instant,
      }),
      itemProperty("Unattuned Play", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "A creature that isn't attuned to the instrument attempts to play it",
        save: { ability: ["con"], formula: "16" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["necrotic"] })],
        selfTarget: true,
        noeffect: true,
        // the attunement default would hide it from the only creatures it applies to
        data: { ...instant, visibility: { requireMagic: false } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: InstrumentOfRosesAndThorns.DIE,
        activityMatch: InstrumentOfRosesAndThorns.ENERVATE,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You have an Enervation die, the same size as the bard's Bardic Inspiration die, for 1 minute or until it is rolled. When you make an ability check or attack roll, the bard can use a reaction to roll it and subtract the result from your total; a total of 0 or lower also deals 6d6 necrotic damage to you. Each further failed save adds another die, which the effect does not count: track them by hand.",
        },
      },
    ];
  }

}
