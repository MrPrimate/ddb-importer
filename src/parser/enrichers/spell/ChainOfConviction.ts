import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Strength save pulls the target up to 30 feet toward the caster and binds it: it can't
 * move or teleport more than 30 feet away, and the caster has Advantage on attacks against it
 * (AC5e; midi grants it to every attacker, so it is left out there). It repeats the save at the end
 * of each of its turns (Repeat Save, and a midi OverTime).
 */
export default class ChainOfConviction extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("str", "The end of each of the bound creature's turns; a success ends the spell on it"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Chain of Conviction: Bound",
        activityMatch: "Cast",
        options: {
          description: "Tethered to the caster: you can't move or teleport to a space more than 30 feet away from them, and they have Advantage on attack rolls against you. Repeat the Strength save at the end of each of your turns, ending the spell on yourself on a success. The spell ends if the caster is ever more than 30 feet away.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("effectOriginTokenId === tokenId", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "str", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
