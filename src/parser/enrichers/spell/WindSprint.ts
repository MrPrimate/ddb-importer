import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, selfTarget } from "../data/ActivityShapes";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * Parses as an attack from the description wording; it is a self buff that adds
 * a one-off 2d6 slashing rider to the next melee weapon hit this turn: with AC5e a once-only
 * damage bonus, otherwise the slot-free Wind Damage activity.
 */
export default class WindSprint extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    // the spell's 60 ft is how far the wind carries you, so the range stays; the rider rides the
    // caster, so the target is the caster's own rather than the spell's "one creature"
    return {
      data: { target: selfTarget() },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Wind Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Your next melee weapon hit before the end of the turn",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "slashing", scalingMode: "none", scalingNumber: null }),
          ],
        },
        // the dice ride the weapon hit, so they double on a critical
        overrides: { allowCritical: true },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wind Sprint",
        ac5eOnly: true,
        options: {
          // "the next time you hit ... before the end of the turn" - rides the caster; the
          // spell's own duration must not be inherited beside a turn-edge expiry
          expiry: "turnEnd",
          durationSeconds: null,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=2d6[slashing]; once; mwak",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }

}
