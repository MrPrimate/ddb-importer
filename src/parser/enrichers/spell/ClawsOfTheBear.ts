import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, attackPatch, rangePatch } from "../data/ActivityShapes";

/** The claw damage, stepping with the slot as described below. */
const CLAW_DAMAGE = "(3 + min(2, floor((@item.level - 3) / 2)) + floor(@item.level / 9))d(10 - 2 * floor(@item.level / 9)) + @mod";

/**
 * The cast is the first claw attack and later claw attacks are the slot-free Claw: a melee spell
 * attack for slashing damage plus the spellcasting modifier, Prone on a hit (when the target is at
 * most one size larger, which is text). The dice step with the slot rather than adding per level:
 * 3d10 at 4th, 4d10 at 5th-6th, 5d10 at 7th-8th and 6d8 at 9th, written as one formula, the
 * 9th-level step adding a die and lowering the faces.
 */
export default class ClawsOfTheBear extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ customFormula: CLAW_DAMAGE, type: "slashing", scalingMode: "none", scalingNumber: null }),
      ],
      data: { sort: 1, range: rangePatch({ units: "touch", override: true }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Claw",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("Any later attack with the claws while the spell lasts"),
        build: {
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ customFormula: CLAW_DAMAGE, type: "slashing", scalingMode: "none", scalingNumber: null }),
          ],
          generateRange: true,
          rangeOverride: rangePatch({ units: "touch", override: true }),
        },
        overrides: {
          data: {
            sort: 2,
            attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "spell" }),
          },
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
        name: "Claws of the Bear: Prone",
        activitiesMatch: ["Cast", "Claw"],
        statuses: ["Prone"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "You are knocked Prone (only a creature no more than one size larger than the caster).",
        },
      },
    ];
  }

}
