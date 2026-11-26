import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * DDB's generated save sat beside the attack with no effect. A hit leaves the target weakened,
 * dealing half damage with weapon attacks and spells (halved by hand), until it succeeds on the
 * Constitution save it makes at the end of each of its turns (Repeat Save, and a midi OverTime).
 */
export default class VileNecrosis extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("con", "The end of each of the weakened creature's turns; a success ends the weakness"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Vile Necrosis: Weakened",
        activityMatch: "Cast",
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You deal half damage with weapon attacks and spells. Make a Constitution save at the end of each of your turns, ending the weakness on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
