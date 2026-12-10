import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Stupor Poison (Abomination Vaults): a DC 14 Constitution save or Poisoned for 1 hour (DDB's save),
 * with attack rolls against the creature having Advantage (AC5e or midi-qol), repeating the save at
 * the end of each of its turns. Failing by 5 or more also leaves it Unconscious while Poisoned this
 * way, until it takes damage or is shaken awake. That effect stacks with the Poisoned one, so it is
 * applied by an activity of its own rather than linked to the save, which Midi-QOL would apply on any
 * failure.
 */
export default class StuporPoison extends DDBEnricherData {

  static STUPOR = "Stupor (Failed by 5 or More)";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(StuporPoison.STUPOR, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        condition: "A creature that fails the poison's save by 5 or more",
        range: { value: null, units: "spec", special: "The poisoned creature" },
        data: { duration: activityDuration({ units: "hour", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Stupor Poison: Poisoned",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        statuses: ["Poisoned"],
        ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
        midiChanges: [helper.unsignedAddChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Attack rolls against you have Advantage. Repeat the save at the end of each of your turns, ending the condition on a success.",
        },
      },
      {
        name: "Stupor Poison: Stupor (Failed by 5 or More)",
        activityMatch: StuporPoison.STUPOR,
        statuses: ["Unconscious"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Unconscious while Poisoned by the Stupor Poison. You wake up if you take damage or another creature takes an action to shake you awake. Remove this effect too when the Poisoned effect ends.",
        },
      },
    ];
  }

  // the spent dose stays at quantity 0, so Stupor (Failed by 5 or More) can still be used after the save
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
