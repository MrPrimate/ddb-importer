import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activitySave } from "../data/ActivityShapes";

/**
 * Cast is the Charisma save (DDB also made a spell attack): a humanoid that fails is Enraged,
 * hostile to every creature, and must pass a DC 10 Constitution save at the start of each of its
 * turns to keep concentrating on a spell. Force Attack is the caster's action making enraged
 * creatures (one more per slot level above 3rd) use their reactions to attack; the repeat save
 * after such an attack, or on taking damage, is the slot-free Repeat Save.
 */
export default class Enrage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        save: activitySave({ ability: ["cha"], calculation: "spellcasting" }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Force Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "action", value: 1, condition: "" },
        target: {
          override: true,
          affects: { count: "@item.level - 2", type: "creature", choice: false, special: "Enraged creatures; each uses its reaction to make one melee weapon attack against a random creature within its reach" },
          template: {},
        },
        overrides: { data: { sort: 2 } },
      }),
      repeatSave("cha", "After it attacks a creature it was friendly towards, or whenever it takes damage; a success ends the effect on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Enrage: Enraged",
        activityMatch: "Cast",
        options: {
          expiry: null,
          description: "You are hostile towards all creatures. If you are concentrating on a spell, you must succeed on a DC 10 Constitution saving throw at the start of each of your turns or lose concentration. As an action the caster can make you use your reaction to make one melee weapon attack against a random creature within your reach. Repeat the Charisma save after attacking a creature you were friendly towards, and whenever you take damage, ending the effect on a success.",
        },
      },
    ];
  }

}
