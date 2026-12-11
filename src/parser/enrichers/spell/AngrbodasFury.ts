import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { targetPatch } from "../data/ActivityShapes";

/**
 * A failed Wisdom save makes the target Vulnerable to the damage type the caster picks, one effect
 * per type (midi asks for one). A creature Immune to that type loses the Immunity instead and is
 * not Vulnerable: the effect removes both the Immunity and adds the Vulnerability, so for an
 * immune creature the Vulnerability is removed by hand, as the description says. The target
 * repeats the save at the end of each of its turns (Repeat Save, or the midi OverTime).
 */
export default class AngrbodasFury extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "At the end of each of the target's turns; a success ends the spell"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.allDamageTypes().map((type) => ({
      name: `Angrboda's Fury: ${utils.capitalize(type)} Vulnerability`,
      activityMatch: "Cast",
      options: {
        description: `You have Vulnerability to ${utils.capitalize(type)} damage. If you had Immunity to it, you lose the Immunity and take the damage normally instead: remove the Vulnerability by hand. Repeat the Wisdom save at the end of each of your turns, ending the spell on a success.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.damageVulnerabilityChange(type),
        // a leading "-" removes the entry from dnd5e's trait set
        DDBEnricherData.ChangeHelper.unsignedAddChange(`-${type}`, 30, "system.traits.di.value"),
      ],
      midiChanges: [
        DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "wis", dc: "@attributes.spell.dc" }),
      ],
    }));
  }

}
