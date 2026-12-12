import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration, damagePatch, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Sloughing Toxin (Abomination Vaults): a poisoned creature feels nothing until the end of its next
 * turn, then makes a DC 15 Constitution save or is Poisoned for 1 hour (DDB's save, whose 1d4 poison
 * is not the save's). While Poisoned this way, the first time each turn it moves at least 5 feet or
 * makes an attack roll it takes 1d4 poison: a damage activity of its own. It repeats the save at the
 * end of each of its turns, ending the effect on a success; failing by 5 or more stops the repeats
 * (by hand).
 */
export default class SloughingToxin extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Sloughing Toxin",
      activationCondition: "A creature subjected to the poison makes the save at the end of its next turn, unless the poison is neutralized first",
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
        damage: damagePatch({ onSave: "none", parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Sloughing Pain", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "The first time each turn the poisoned creature moves at least 5 feet or makes an attack roll",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["poison"] })],
        range: specialRange("The poisoned creature"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sloughing Toxin: Poisoned",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Dry skin and burning muscles: the first time each turn you move at least 5 feet or make an attack roll, you take [[/damage 1d4 poison]]. Repeat the save at the end of each of your turns, ending the effect on a success; if a save fails by 5 or more, you can't attempt it again until the poison runs its course.",
        },
      },
    ];
  }

  // the spent dose stays at quantity 0, so Sloughing Pain can still be used after the save
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
