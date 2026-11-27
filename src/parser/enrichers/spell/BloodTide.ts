import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieDamageActivities } from "./_HitDiceSpell";

/**
 * Grim Hollow blood magic: six Hit Point Dice (one more per slot level above 6th) are spent with the
 * slot, and each creature in the Line makes a Dexterity save against those dice plus the
 * spellcasting modifier as Bludgeoning damage, one save per die size. A failure also knocks the
 * creature Prone; the 100-foot push is left to the table.
 */
export default class BloodTide extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieDamageActivities({ name: "Cast Spell", count: 6, type: "bludgeoning", bonus: "@mod", perLevel: true, save: "dex" })
      .map((activity) => ({ ...activity, build: { ...activity.build, noeffect: false } }));
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blood Tide: Prone",
        statuses: ["Prone"],
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          durationSeconds: null,
          description: "You were pushed 100 feet away from the caster along the Line.",
        },
      },
    ];
  }

}
