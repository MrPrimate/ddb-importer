import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieHealActivities } from "./_HitDiceSpell";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = {
  override: true,
  affects: { count: "1", type: "creature", choice: false, special: "A creature that died within the last 10 minutes" },
  template: {},
};

/**
 * Grim Hollow blood magic: three Hit Point Dice are spent with the slot and rolled as the revived
 * creature's Temporary Hit Points, one heal per die size, applying Reanimated (+2 to D20 Tests while
 * they last). Return to Life restores the 1 Hit Point. The Temporary Hit Point lost each turn and the
 * Exhaustion level once they are gone are by hand.
 */
export default class Reanimate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieHealActivities({ name: "Cast Spell", count: 3, temp: true, target: TARGET })
        .map((activity) => ({ ...activity, build: { ...activity.build, noeffect: false } })),
      slotFreeActivity({
        name: "Return to Life",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Part of the casting: the creature returns to life",
        }),
        target: TARGET,
        build: {
          noeffect: true,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "1", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 10 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reanimated",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          durationSeconds: null,
          description: "While you have Temporary Hit Points from the spell, you have a +2 bonus to ability checks, attack rolls and saving throws. You lose 1 of them at the start of each of your turns, and gain 1 Exhaustion level once they are gone.",
        },
        changes: [DDBEnricherData.ChangeHelper.ruleBonusChange("d20", 2)],
      },
    ];
  }

}
