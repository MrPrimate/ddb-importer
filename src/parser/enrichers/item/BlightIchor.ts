import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRange, specialDuration } from "../data/ActivityShapes";

/**
 * Blight Ichor (Explorer's Guide to Wildemount): a living creature (not a construct or undead) that
 * takes a dose gains Advantage on Intelligence and Wisdom checks and vulnerability to psychic
 * damage for 1 hour, and makes a DC 15 Constitution save against being poisoned for 1d6 hours and
 * suffering the confusion spell for 1 minute. An undead creature instead gains Advantage on
 * Dexterity checks and immunity to the frightened condition for 1 hour (Undead Dose).
 */
export default class BlightIchor extends DDBEnricherData {

  static UNDEAD = "Undead Dose";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Dose",
      activationCondition: "A creature that is neither a construct nor undead",
      // the effects keep their own lengths; an hour here would end the 1d6-hour poison early
      data: {
        duration: specialDuration("1 hour (benefit); 1d6 hours (poisoned); 1 minute (confusion)"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(BlightIchor.UNDEAD, {
        activationType: "action",
        condition: "An undead creature subjected to a dose",
        charges: "1",
        range: activityRange({ units: "touch", value: "" }),
        targetCreature: true,
        duration: activityDuration({ units: "hour", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Blight Ichor",
        activityMatch: "Dose",
        onSave: true,
        changes: [
          helper.advantageAbilityCheckChange("int"),
          helper.advantageAbilityCheckChange("wis"),
          helper.damageVulnerabilityChange("psychic"),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
        },
      },
      {
        name: "Blight Ichor: Poisoned",
        activityMatch: "Dose",
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Poisoned for 1d6 hours.",
        },
      },
      {
        name: "Blight Ichor: Confused",
        activityMatch: "Dose",
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "You suffer the effects of the confusion spell for 1 minute.",
        },
      },
      {
        name: "Blight Ichor: Undead",
        activityMatch: BlightIchor.UNDEAD,
        changes: [
          helper.advantageAbilityCheckChange("dex"),
          helper.conditionImmunityChange("frightened"),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
        },
      },
    ];
  }

}
