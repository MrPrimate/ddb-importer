import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave } from "../data/ActivityShapes";

/**
 * DDB halves the 1d6 thunder on a save, but the cast's damage falls only on a success: a creature
 * that succeeds takes 1d6 and loses verbal spells until the end of its next turn, one that fails
 * loses verbal spells and takes the 1d6 at the start of each of the caster's turns until it saves at
 * the end of its own turn. The cast's save deals nothing; the success damage, the droning damage
 * and the repeat save are slot-free activities.
 */
export default class LeilochsIrritatingKazoo extends DDBEnricherData {

  static thunder(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "thunder", scalingMode: "none", scalingNumber: null });
  }

  static DAMAGE_TARGET: I5eActivityTarget = { override: true, affects: { count: "", type: "creature", choice: false, special: "" }, template: {} };

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Success Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Each creature that succeeds on its initial save",
        }),
        target: LeilochsIrritatingKazoo.DAMAGE_TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [LeilochsIrritatingKazoo.thunder()],
        },
      }),
      slotFreeActivity({
        name: "Droning Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of your turns, each creature that failed its save and has not yet ended the effect",
        }),
        target: LeilochsIrritatingKazoo.DAMAGE_TARGET,
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [LeilochsIrritatingKazoo.thunder()],
        },
      }),
      slotFreeActivity({
        name: "Repeat Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the end of each of an affected creature's turns; a success ends the effect",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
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
        name: "Leiloch's Irritating Kazoo",
        activityMatch: "Cast",
        options: {
          expiry: null,
          description: "You can't cast spells with verbal components, and you take 1d6 thunder damage at the start of each of the caster's turns. Repeat the saving throw at the end of each of your turns, ending the effect on a success.",
        },
      },
      {
        name: "Leiloch's Irritating Kazoo: Drowned Out",
        activityMatch: "Cast",
        onSave: true,
        options: {
          expiry: "targetEnd",
          description: "You can't cast spells with verbal components until the end of your next turn.",
        },
      },
    ];
  }

}
