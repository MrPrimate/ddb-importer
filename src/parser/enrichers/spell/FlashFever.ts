import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch, reactionActivation } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "A creature you can see" }, template: {} };

/**
 * DDB rolled every damage of the spell as the cast. The Constitution save deals nothing: a failure
 * applies the fever and a success ends the spell. Fever Damage is the 1d6 Fire at the start of each
 * of the target's turns (1d6 more per slot level above 3rd, the "initial damage"). Fever Reaction is
 * the 1d6 Fire the caster can deal with a Reaction at that time; it does not scale. The target repeats the save at the end of each turn until it has three successes (the spell
 * ends) or three failures (Fever Breaks, 4d6 Fire, then the spell ends); the tally is by hand.
 */
export default class FlashFever extends DDBEnricherData {

  static feverDamage(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "fire", scalingMode: "whole", scalingNumber: 1 });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: TARGET,
        damage: damagePatch({ onSave: "none", parts: [] }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Fever Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of the target's turns",
        }),
        target: TARGET,
        build: { noeffect: true, generateDamage: true, damageParts: [FlashFever.feverDamage()] },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Fever Reaction",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: reactionActivation("At the start of the target's turn"),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "fire", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 3 } },
      }),
      repeatSave("con", "At the end of each of the target's turns, until three successes (the spell ends) or three failures (the fever breaks)"),
      slotFreeActivity({
        name: "Fever Breaks",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target fails three of the saves; the spell then ends",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "fire", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 11 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Flash Fever",
        activityMatch: "Cast",
        options: {
          description: "You take 1d6 Fire damage at the start of each of your turns. Repeat the Constitution save at the end of each of your turns: three successes end the spell, three failures deal 4d6 Fire damage and end it.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(`label=${this.data.name} (Start of Turn),turn=start,damageRoll=(@spellLevel - 2)d6[fire],damageType=fire,killAnim=true`, 20, "flags.midi-qol.OverTime"),
        ],
      },
    ];
  }

}
