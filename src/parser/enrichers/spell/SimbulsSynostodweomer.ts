import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The healing is rolled from the target's own Hit Point Dice whenever it casts a spell with a slot,
 * which an activity on the caster's spell cannot spend, so the cast marks the touched creature for
 * the hour (as the official module copy) and the healing stays text. DDB's text gives the parser a
 * heal with only the modifier, which is not the spell's healing, so it is replaced.
 */
export default class SimbulsSynostodweomer extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Simbul's Synostodweomer",
        activityMatch: "Cast",
        options: {
          durationSeconds: 3600,
          description: "Whenever this creature casts a spell using a spell slot, it can roll a number of its unexpended Hit Point Dice equal to the slot's level and regain Hit Points equal to the total plus the caster's spellcasting ability modifier; those dice are expended.",
        },
      },
    ];
  }

}
