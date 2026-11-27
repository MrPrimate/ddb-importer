import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";

/**
 * A failed Wisdom save Charms the creature until the spell ends or the caster or an ally damages it
 * (DDB gave the condition its own minute and a turn-start expiry); it repeats the save at the end of
 * each of its turns. Advantage on the save for creatures the party is fighting is by hand.
 */
export default class InciteRiot extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "At the end of each of the target's turns; a success ends the spell on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Incite Riot: Charmed",
        statuses: ["Charmed"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are Charmed and Friendly to the caster and their allies until the spell ends or one of them damages you. Use your action to make Unarmed Strikes against the nearest creature other than them, or move towards the nearest one. Repeat the Wisdom save at the end of each of your turns, ending the spell on yourself on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
