import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration, specialRange, targetPatch } from "../data/ActivityShapes";

/**
 * Corecut Dagger (Tal'Dorei Campaign Setting Reborn): a +1 dagger (DDB's). When you hit, you can
 * spend 1 Hit Die for an extra 3d6 necrotic: a damage rider used after the hit, spending the Hit
 * Die, in place of DDB's restricted attack (which would spend it before the attack roll). Its curse
 * (magical healing costs a Hit Die; spending your last kills you) stays in the description.
 */
export default class CorecutDagger extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Spend a Hit Die", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: "1", scaling: { mode: "", formula: "" } } as I5eConsumptionTarget],
        data: {
          // the rider's dice double on a critical hit like the hit's own
          damage: { critical: { allow: true }, parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "necrotic" })] },
          duration: instantDuration(),
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "You hit with an attack using the dagger: spend 1 Hit Die for the extra necrotic damage" },
        rangeOverride: specialRange("The creature you hit"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const [id, activity] of Object.entries(activities)) {
          if (activity.name?.startsWith("Restriction: When you hit with an attack using this weapon, if you spend 1 Hit Die")) {
            delete activities[id];
          }
        }
      },
    };
  }

}
