import DDBEnricherData from "../data/DDBEnricherData";
import { HIT_DIE_SIZES, hitDieActivityNames, hitDieConsumption } from "./_HitDiceSpell";

/**
 * Grim Hollow blood magic: one Hit Point Die (two more per slot level above 1st) is spent with the
 * slot and rolled with 2d12 (1d12 more per slot level), one cast per die size; a utility roll has no
 * damage scaling, so the extra dice read the slot from roll data. A total at least the creature's
 * current Hit Points puts it to sleep for 1 minute, at least its maximum for 24 hours: pick the
 * matching effect (midi asks for one); DAE ends it when the creature takes damage. Waking early (1 Exhaustion level) and the automatic success of creatures that
 * don't sleep are by hand.
 */
export default class Somnolence extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return HIT_DIE_SIZES.map((die) => ({
      init: {
        name: `Cast Spell (d${die})`,
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      },
      build: {
        generateConsumption: true,
        consumptionOverride: hitDieConsumption(die, 1, true, 2),
        generateTarget: true,
        targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
        generateRoll: true,
        rollOverride: {
          prompt: false,
          visible: true,
          name: "Slumber Total",
          formula: `(1 + 2 * @scaling.increase)d${die} + (2 + @scaling.increase)d12`,
        },
      },
      overrides: { data: { midiProperties: { chooseEffects: true } } },
    }));
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const description = "You are in a magical slumber. It ends if you take damage or someone within 5 feet takes an action to shake you awake; woken early, you gain 1 Exhaustion level.";
    return [
      {
        name: "Magical Slumber",
        statuses: ["Unconscious"],
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: { durationSeconds: 60, description },
        daeSpecialDurations: ["isDamaged"],
      },
      {
        name: "Deep Slumber (24 Hours)",
        statuses: ["Unconscious"],
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: { durationSeconds: 86400, description },
        daeSpecialDurations: ["isDamaged"],
      },
    ];
  }

}
