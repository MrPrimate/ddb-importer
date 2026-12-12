import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { damagePatch, feetRange, instantDuration, specialActivation, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Forgework Dragon Shield (The Griffon's Saddlebag: Book Two): +1 AC on top of the shield's own
 * (DDB's). Once per dawn, when a creature within 5 feet misses you with an attack, a reaction blasts it
 * with flame: DC 15 Dexterity save, 3d10 fire and ignited on a failure, half and not ignited on a
 * success. An ignited creature takes 1d10 fire at the start of each of its turns until a creature
 * takes an action to douse it (midi OverTime, or a damage activity to roll by hand).
 */
export default class ForgeworkDragonShield extends DDBEnricherData {

  static RETALIATE = "Dragon's Retaliation";
  static BURN = "Ignited: Fire Damage";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ForgeworkDragonShield.RETALIATE,
      activationType: "reaction",
      activationCondition: "A creature within 5 feet of you misses you with an attack: a gout of flame erupts from the shield's dragon maw",
      overrideActivation: true,
      noTemplate: true,
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, types: ["fire"] })],
        }),
        range: feetRange("5"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The attacker",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(ForgeworkDragonShield.BURN, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        data: {
          damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["fire"] })] }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: specialActivation("At the start of each of the ignited creature's turns, until a creature takes an action to douse the fire (midi-qol rolls this itself from the Ignited effect)"),
        rangeOverride: specialRange("The ignited creature"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: templatePatch(),
          override: true,
        }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ignited",
        activityMatch: ForgeworkDragonShield.RETALIATE,
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange("turn=start,damageRoll=1d10,damageType=fire,label=Ignited,allowIncapacitated=true", 20, "flags.midi-qol.OverTime"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "Takes 1d10 fire damage at the start of each of its turns until a creature takes an action to douse the fire (midi-qol rolls it; without midi-qol roll Ignited: Fire Damage from the shield). Apply on a failed save only.",
        },
      },
    ];
  }

}
