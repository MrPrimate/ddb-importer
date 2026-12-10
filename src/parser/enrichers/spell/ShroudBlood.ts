import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieCastActivities } from "./_HitDiceSpell";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { rangePatch } from "../data/ActivityShapes";

const TARGET: I5eActivityTarget = {
  override: true,
  affects: { count: "1", type: "willing", choice: false, special: "You or a willing creature within 30 feet" },
  template: {},
};

/**
 * Grim Hollow blood magic: one Hit Point Die is spent with the slot, one cast per die size, giving
 * the target Advantage on Stealth checks. When it loses the Invisible condition, its Reaction (Turn
 * Invisible) makes it Invisible again for a round per Hit Point Die spent, one at the base level;
 * that ends early when it attacks, deals damage or casts a spell. The extra target of each higher
 * slot is left to the table.
 */
export default class ShroudBlood extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 1, target: TARGET, range: rangePatch({ units: "ft", value: "30", override: true }) }),
      slotFreeActivity({
        name: "Turn Invisible",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "reaction", value: 1, condition: "The shrouded creature loses the Invisible condition" },
        target: { ...TARGET, affects: { ...TARGET.affects, special: "The shrouded creature" } },
        overrides: { data: { sort: 10, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shroud Blood",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          description: "You have Advantage on Dexterity (Stealth) checks. When you lose the Invisible condition, you can take a Reaction to become Invisible again for 1 round per Hit Point Die spent on the spell.",
        },
        changes: [DDBEnricherData.ChangeHelper.advantageSkillChange("ste")],
      },
      {
        name: "Shrouded Invisibility",
        statuses: ["Invisible"],
        activityMatch: "Turn Invisible",
        // DAE has no "deals damage" end, so that one is by hand
        daeSpecialDurations: ["1Attack", "1Spell"],
        options: {
          durationSeconds: 6,
          description: "You are Invisible until you make an attack roll, deal damage or cast a spell.",
        },
      },
    ];
  }

}
