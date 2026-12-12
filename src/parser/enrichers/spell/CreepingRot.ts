import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB made this a damage roll with no save. Each target makes a Constitution save: 3d8 Necrotic and
 * Poisoned for the duration on a failure, half and no condition on a success. The first target and
 * three more within 30 feet of it, one more per slot level above 3rd. A Poisoned target takes 1d8
 * Necrotic at the start of each of its turns (Turn Start Damage) and repeats the save at the end
 * (Repeat Save, and a midi OverTime).
 */
export default class CreepingRot extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        save: activitySave({
          ability: ["con"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
        }),
        target: targetPatch({
          type: "creature",
          count: "@item.level + 1",
          choice: false,
          special: "A first target and others within 30 feet of it, or nonmagical plants",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Start Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each of the Poisoned creature's turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { data: { sort: 2 } },
      }),
      repeatSave("con", "The end of each of the Poisoned creature's turns; a success ends the spell on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Creeping Rot: Poisoned",
        activityMatch: "Cast",
        statuses: ["Poisoned"],
        options: {
          description: "You take 1d8 Necrotic damage at the start of each of your turns. Repeat the Constitution save at the end of each of your turns, ending the spell on yourself on a success.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overTimeSaveChange({ document: this.data, turn: "end", saveAbility: "con", dc: "@attributes.spell.dc" }),
        ],
      },
    ];
  }

}
