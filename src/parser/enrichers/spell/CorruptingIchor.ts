import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch } from "../data/ActivityShapes";

/**
 * The hit is 2d8 necrotic. Until the target wipes the phlegm off with its action it takes 1d4
 * necrotic (+1d4 per slot level above 1st) at the start of each of its turns (Turn Start Damage,
 * slot-free, and a midi OverTime) and regains only half the hit points it would. Halving healing
 * has no dnd5e or module flag, so it is on the marker, which is removed by hand when wiped off.
 */
export default class CorruptingIchor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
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
          condition: "The start of each of the target's turns, until it wipes off the phlegm",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Corrupting Ichor",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.ATTACK],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You take necrotic damage at the start of each of your turns and regain only half the hit points you would, until you use your action to wipe off the phlegm (remove this effect then).",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `turn=start,label=${this.data.name} (Start of Turn),damageRoll=(@spellLevel)d4,damageType=necrotic,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
