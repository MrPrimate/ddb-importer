import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch } from "../data/ActivityShapes";

/**
 * DDB rolled the worms' 2d6 with the initial 4d6. The cast is a Constitution save for 4d6 piercing
 * (half on a success, which also ends the spell), and a failure applies the worms: the slot-free
 * End of Turn Damage deals 2d6 piercing at the end of each of the target's turns, and the midi
 * OverTime rolls it there. Both grow by 1d6 per slot level above 2nd (`@spellLevel` d6 is 2d6 at
 * 2nd). Fleshy Undead saving with Disadvantage is left to the text.
 */
export default class WormsRepast extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "piercing", scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "End of Turn Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The end of each of the target's turns while the worms remain",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "piercing", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { allowCritical: false, data: { sort: 2 } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Worm's Repast",
        activityMatch: "Cast",
        options: {
          description: "Spectral worms gnaw at your flesh. You take 2d6 Piercing damage (more from a higher slot) at the end of each of your turns while the worms remain.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `label=${this.data.name} (End of Turn),turn=end,damageRoll=(@spellLevel)d6[piercing],damageType=piercing,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
