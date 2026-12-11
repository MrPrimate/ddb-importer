import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, durationPatch, targetPatch } from "../data/ActivityShapes";

/**
 * A failed save sets the compulsion as a tracker (DDB applied Poisoned at once). The target saves
 * again at the end of each of its turns and each time it takes damage, with Advantage on the
 * latter, and the spell ending poisons it for 1 hour unless it comes from a cannibalistic culture:
 * a slot-free save that applies that Poisoned on a success.
 */
export default class FeastOfFlesh extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Repeat Save", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          generateDamage: false,
          generateConsumption: false,
          noSpellslot: true,
          generateDuration: true,
          durationOverride: durationPatch({ units: "hour", value: "1", concentration: false }),
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "End of each of the target's turns, or when it takes damage (with Advantage); a success ends the spell",
          }),
          saveOverride: activitySave({ ability: ["cha"], calculation: "spellcasting" }),
          generateTarget: true,
          targetOverride: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
        },
        overrides: { noConsumeTargets: true, noSpellslot: true },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Feast of Flesh: Hunger",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
          description: "Your teeth become needlelike and you can pinpoint creatures of your type within 150 feet by scent. On your turn you must move toward the nearest of them by the fastest means, and within 5 feet of one you must use your bonus action to bite it (proficient, 1d6 + your Strength modifier piercing damage); with none within 150 feet, you attack the closest living creature. Repeat the save at the end of each of your turns and when you take damage (with Advantage).",
        },
      },
      {
        name: "Feast of Flesh: Poisoned",
        activityMatch: "Repeat Save",
        onSave: true,
        statuses: ["Poisoned"],
        options: {
          durationSeconds: 3600,
          description: "Poisoned for 1 hour after the hunger ends, unless you are a cannibal or come from a cannibalistic culture.",
        },
      },
    ];
  }

}
