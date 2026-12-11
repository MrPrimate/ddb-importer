import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { bonusActivation } from "../data/ActivityShapes";

/**
 * A failed Wisdom save charms the target, which must use its action to attack a creature the caster
 * picks. It repeats the save at the end of each of its turns (Repeat Save, and a midi OverTime). On
 * later turns the caster keeps control with the slot-free Maintain Control bonus action, or the
 * spell ends.
 */
export default class PuppetMaster extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "The end of each of the Charmed creature's turns; a success ends the spell on it"),
      slotFreeActivity({
        name: "Maintain Control",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: bonusActivation("Each of your later turns, or the spell ends"),
        target: SELF_TARGET,
        build: { noeffect: true },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Puppet Master: Charmed",
        statuses: ["Charmed"],
        options: {
          description: "On your turn, use your action to make a melee attack against a creature the caster mentally chooses, moving to reach it if necessary. Repeat the Wisdom save at the end of each of your turns, ending the spell on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
