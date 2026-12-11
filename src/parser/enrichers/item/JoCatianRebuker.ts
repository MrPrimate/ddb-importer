import DDBEnricherData from "../data/DDBEnricherData";
import { DICTIONARY } from "../../../config/_module";
import utils from "../../../lib/Utils";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, feetRange } from "../data/ActivityShapes";

/**
 * Jo'Catian Rebuker (The Griffon's Saddlebag: Book Two): a shield with 3 charges, 1d3 back at dawn
 * (DDB's). When a creature you can see within 30 feet damages you, your reaction spends a charge to
 * reduce the damage by 1d6 (DDB's reaction, made Rebuke with the roll) and can pick an ability: the
 * creature has Disadvantage on its next save of that ability until the end of its next turn, one
 * effect per ability (AC5e removes it after that save). A creature can't be rebuked again for 1
 * minute (text); spending the Jo'Catian Denier's charges instead is by hand.
 */
export default class JoCatianRebuker extends DDBEnricherData {

  static REBUKE = "Rebuke";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const rebuke = itemFeature(JoCatianRebuker.REBUKE, {
      activationType: "reaction",
      condition: "You take damage from a creature you can see within 30 feet while holding the shield: reduce the damage by the roll, then you can apply the effect for an ability of your choice to that creature. A creature can't be affected again for 1 minute",
      charges: "1",
      range: feetRange("30"),
      targetCreature: true,
      roll: activityRoll({ formula: "1d6", name: "Damage Reduction" }),
      effects: true,
    });
    // one ability applies: midi would apply every linked effect without the choice
    foundry.utils.setProperty(rebuke, "overrides.data.midiProperties", { chooseEffects: true });
    return [rebuke];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return DICTIONARY.actor.abilities.map((ability) => ({
      name: `Rebuked: ${utils.capitalize(ability.long)}`,
      activityMatch: JoCatianRebuker.REBUKE,
      changes: [helper.abilitySaveRollModeChange(ability.value, helper.DISADVANTAGE)],
      // once deletes the whole effect after that save, the core change with it
      ac5eChanges: [helper.ac5eChange(`once; ability.${ability.value}; name=Rebuked`, 20, "flags.automated-conditions-5e.save.disadvantage")],
      options: {
        transfer: false,
        durationSeconds: 6,
        expiry: "targetEnd",
        description: `Disadvantage on your next ${utils.capitalize(ability.long)} saving throw before the end of your next turn. Remove this effect after that save.`,
      },
    }));
  }

}
