import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * The Constitution save deals 5d8 poison (+1d8 per slot level above 3rd), half on a success, and
 * a failure is Poisoned for 1 minute, repeating the save at the end of each of its turns (Repeat
 * Save, or the effect's midi OverTime). A completely submerged target takes d10s instead: DDB rolled
 * both together, so Cast (Submerged) is the second cast.
 */
export default class TheBends extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, type: "poison", scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: { sort: 1 },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Cast (Submerged)",
          removeDamageParts: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 5, denomination: 10, type: "poison", scalingMode: "whole", scalingNumber: 1 }),
          ],
          data: { sort: 2 },
        },
      },
      repeatSave("con", "At the end of each of the target's turns; a success ends the Poisoned condition"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "The Bends: Poisoned",
        activitiesMatch: ["Cast", "Cast (Submerged)"],
        statuses: ["Poisoned"],
        options: {
          durationSeconds: 60,
          expiry: null,
          description: "You are Poisoned for 1 minute. Repeat the Constitution save at the end of each of your turns, ending the effect on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
