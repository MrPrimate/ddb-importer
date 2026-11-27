import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieCastActivities } from "./_HitDiceSpell";
import { SELF_TARGET } from "./_SlotFreeActivity";

/**
 * Grim Hollow blood magic: two Hit Point Dice (one more per slot level above 2nd) are spent with the
 * slot, and their roll plus the spellcasting modifier is the wisp's Hit Points, one cast per die size.
 * The wisp's rerolls are a marker on the caster for the hour; its Hit Points are tracked by hand.
 */
export default class BloodWisp extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieCastActivities({
      count: 2,
      perLevel: true,
      roll: { name: "Wisp Hit Points", bonus: "@mod" },
      target: SELF_TARGET,
    });
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blood Wisp",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          durationSeconds: 3600,
          description: "A wisp circles your head (AC 10 + your spellcasting ability modifier). Each time you roll damage for a spell, you can reroll one damage die and must use the new roll; the wisp takes damage equal to it, and the spell ends when the wisp drops to 0 Hit Points.",
        },
      },
    ];
  }

}
