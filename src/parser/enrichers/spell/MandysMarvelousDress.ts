import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * The cast dresses a willing creature (DDB made it a Wisdom save). Elegant Flair (a Charisma D20 Test
 * can use 10 instead of the roll) is a d20 minimum rule of 10 for rolls made with Charisma; the
 * effect also carries the midnight duration. Glamorous
 * Ward is the slot-free Wisdom save of a creature that attacks the wearer while seeing it: a failure
 * misses, a success makes it immune for the rest of the spell.
 */
export default class MandysMarvelousDress extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Glamorous Ward",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature that can see the wearer attacks it; a failure misses, a success makes it immune until the spell ends",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateDamage: false,
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", special: "The creature attacking the wearer", override: true }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mandy's Marvelous Dress",
        activityMatch: "Cast",
        options: {
          description: "You wear a fabulous ball gown you can't remove. Elegant Flair: when you make a D20 Test using Charisma you can replace the roll with a 10. Glamorous Ward: a creature that can see you and attacks you must succeed on a Wisdom save or miss; on a success it is immune to the ward until the spell ends. The spell lasts until the next midnight where time passes normally, otherwise 24 hours.",
        },
        changes: [
          // every D20 Test made with Charisma: checks, skills, saves and attacks
          DDBEnricherData.ChangeHelper.ruleChange({
            category: "d20",
            type: "dnd5e.minimum",
            value: 10,
            conditions: { k: "roll.ability", o: "exact", v: "cha" },
          }),
        ],
      },
    ];
  }

}
