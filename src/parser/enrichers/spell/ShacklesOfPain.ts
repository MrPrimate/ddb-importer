import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * Cast is the target's Charisma save (DDB had Constitution): a failure links it to the willing
 * source for 1 minute. Each time the source takes damage the target takes psychic damage equal to
 * half of it, the slot-free Linked Damage (0 plus the amount, typed in the roll's situational
 * bonus), and then repeats the save, ending the link on a success.
 */
export default class ShacklesOfPain extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        save: activitySave({ ability: ["cha"], calculation: "spellcasting" }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The target, linked to a willing creature within range (the source)",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Linked Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The source takes damage: half of it, entered as the situational bonus",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", type: "psychic", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
      repeatSave("cha", "Whenever the target takes the linked damage; a success ends the effect"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shackles of Pain: Linked",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
          description: "Each time the source takes damage you take psychic damage equal to half of it, then repeat the Charisma save, ending the effect on a success. If the caster is the source, you take this damage just before they make the Constitution saving throw to keep concentrating.",
        },
      },
    ];
  }

}
