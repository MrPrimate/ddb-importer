import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch } from "../data/ActivityShapes";

/**
 * DDB rolled the 3d6 on the cast and made three effects, two of them the same Blinded. A creature
 * in the cube that sees the sign and fails the Intelligence save is Blinded and Stunned for the
 * duration; a success Blinds it until the end of the caster's next turn. Damage (DAE removes the
 * effect) or a shake from another creature ends the spell for a stunned creature, which then takes
 * the 3d6 Psychic (Stupor Damage). The Contamination Level the caster gains is recorded by hand.
 */
export default class WeaveTheElderSign extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        damage: damagePatch({ parts: [] }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Stupor Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The spell ends for a stunned creature",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "psychic", scalingMode: "none", scalingNumber: null }),
          ],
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
        name: "Weave the Elder Sign: Stunned",
        activityMatch: "Cast",
        statuses: ["Blinded", "Stunned"],
        daeSpecialDurations: ["isDamaged"],
        options: {
          durationSeconds: 60,
          expiry: null,
          description: "Taking damage, or another creature using an action to shake you, ends the spell for you, and you then take 3d6 Psychic damage.",
        },
      },
      {
        name: "Weave the Elder Sign: Blinded",
        activityMatch: "Cast",
        onSave: true,
        statuses: ["Blinded"],
        options: {
          durationSeconds: null,
          expiry: "sourceEnd",
        },
      },
    ];
  }

}
