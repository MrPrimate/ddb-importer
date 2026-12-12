import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch, reactionActivation } from "../data/ActivityShapes";

/**
 * The lash is a Constitution save: a failure takes 4d4 fire (+2d4 per slot level above 1st) and
 * tethers, a success takes nothing. A tethered creature takes 2d4 fire (+1d4 per slot level) at the
 * start of each of its turns and repeats the save at the end of each one; both are slot-free
 * follow-ups. Against an interdicted creature the caster can use a reaction to burn a seal, giving
 * the creature Disadvantage on its next save to end the spell. With AC5e that is a `once`
 * Disadvantage limited to Constitution saves against this spell (the save card's item); without it,
 * dnd5e cannot tell that save from any other Constitution save, so the seal is a marker and the
 * Disadvantage is picked in the roll dialog. Both end with the end of the target's next turn, when
 * that save is rolled.
 */
export default class HellsLash extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      splitDamage: true,
      data: {
        damage: damagePatch({ onSave: "none" }),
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
          condition: "The start of each of the tethered creature's turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, type: "fire", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
      }),
      slotFreeActivity({
        name: "Turn End Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The end of each of the tethered creature's turns; a success ends the spell",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: false,
        },
      }),
      slotFreeActivity({
        name: "Burn Seal",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: reactionActivation("The tethered target is interdicted"),
        build: {
          generateDamage: false,
        },
        overrides: {
          data: { flags: { ddbimporter: { joinConcentration: true } } },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const sealDescription = "A seal on you was burned: you have Disadvantage on your next saving throw to end Hell's Lash.";
    return [
      {
        name: `${this.name}: Tethered`,
        activityMatch: "Cast",
        options: {
          description: "Tethered by a crimson lash: take fire damage at the start of each of your turns, and repeat the Constitution saving throw at the end of each one, ending the spell on a success.",
        },
      },
      {
        name: `${this.name}: Burned Seal (native)`,
        activityMatch: "Burn Seal",
        ac5eNever: true,
        options: {
          expiry: "targetEnd",
          description: `${sealDescription} Choose Disadvantage when you roll it.`,
        },
      },
      {
        name: `${this.name}: Burned Seal (AC5e)`,
        activityMatch: "Burn Seal",
        ac5eOnly: true,
        options: {
          expiry: "targetEnd",
          description: sealDescription,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; ability.con && item.identifier === 'hells-lash'", 20, "flags.automated-conditions-5e.save.disadvantage"),
        ],
      },
    ];
  }

}
