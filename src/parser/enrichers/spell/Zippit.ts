import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch, reactionActivation, targetPatch } from "../data/ActivityShapes";

/**
 * DDB put the tearing damage on the cast. The cast is the Constitution save that fuses the target's
 * mouth shut (a Silenced marker; a verbal spell it was casting is wasted but keeps its slot). At the
 * end of each of its turns it can make a Strength save (Tear Open Save, slot-free, and a midi
 * OverTime); tearing its mouth open on a success, or cutting it open with a blade as an action,
 * deals 1d8 slashing (+1d8 per slot level above 3rd) through the slot-free Tear Damage.
 */
export default class Zippit extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      removeDamageParts: true,
      data: {
        sort: 1,
        activation: reactionActivation("A creature you can see within 60 feet vocalizes"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The vocalizing creature",
          override: true,
        }),
        damage: damagePatch({ onSave: "none", parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Tear Open Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The end of each of the silenced creature's turns; a success tears its mouth open",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Tear Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature tears its mouth open (a successful save) or cuts it open as an action",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "slashing", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Zippit!: Silenced",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        options: {
          description: "Your mouth is fused shut: you can't speak or cast spells with verbal components. At the end of each of your turns you can make a Strength saving throw, tearing your mouth open on a success; as an action you can cut it open with a blade instead. Either way you take slashing damage and the effect ends.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(
            `label=${this.data.name} (End of Turn),turn=end,saveDC=@attributes.spell.dc,saveAbility=str,saveRemove=true,saveMagic=true,killAnim=true`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

}
