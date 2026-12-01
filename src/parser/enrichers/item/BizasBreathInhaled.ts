import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Biza's Breath (Inhaled) (Journeys through the Radiant Citadel): DC 16 Constitution or poisoned for 1
 * minute, using its action each turn to make a melee attack against a random creature within reach;
 * it repeats the save at the end of each of its turns (a midi OverTime save). The parse's poisoned
 * status effect is rebuilt with the attack rule and the repeated save.
 */
export default class BizasBreathInhaled extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Biza's Breath: Poisoned",
      statuses: ["Poisoned"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Poisoned. You must use your action to make a melee attack against a randomly determined creature within your reach; with none in reach you do nothing on your turn. Repeat the DC 16 Constitution save at the end of each of your turns, ending the effect on a success.",
      },
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: 16 }),
      ],
    }];
  }

}
