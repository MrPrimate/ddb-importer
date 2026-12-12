import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB made this a spell attack. A creature with Intelligence 4 or higher makes an Intelligence save
 * or is Charmed for the duration: Disadvantage on Wisdom (Perception) checks and on Concentration
 * saves, 1d6 Psychic at the start of each of its turns (Turn Start Damage, 1d6 more per slot level
 * above 2nd) and a save at the end of each (Repeat Save, and a midi OverTime).
 */
export default class HarrowingBallad extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        save: activitySave({
          ability: ["int"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({ parts: [] }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature with an Intelligence of 4 or higher",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Start Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each of the Charmed creature's turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "psychic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 2 } },
      }),
      repeatSave("int", "The end of each of the Charmed creature's turns; a success ends the spell"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Harrowing Ballad: Charmed",
        activityMatch: "Cast",
        statuses: ["Charmed"],
        options: {
          description: "A ballad only you can hear: 1d6 Psychic damage at the start of each of your turns, and Disadvantage on Wisdom (Perception) checks and on saves to maintain Concentration. Repeat the Intelligence save at the end of each of your turns, ending the spell on a success.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageSkillChange("prc"),
          DDBEnricherData.ChangeHelper.concentrationRollModeChange(DDBEnricherData.ChangeHelper.DISADVANTAGE),
        ],
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "int", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
