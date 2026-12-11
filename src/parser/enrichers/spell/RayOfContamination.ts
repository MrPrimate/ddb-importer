import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityRoll, activityTarget } from "../data/ActivityShapes";

/**
 * Each slot level above 6th adds a target, not damage: DDB's extra-target scaling arrives on the
 * damage modifier and reads as +1 damage per level. A slot-free utility rolls the 1d4 levels of
 * contamination a failed save gives, which are recorded by hand like the caster's own level.
 */
export default class RayOfContamination extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        // the activity owns its target so the count can scale; targetType would also set range to self
        target: activityTarget({
          type: "creature",
          count: "@item.level - 5",
          prompt: true,
        }),
      },
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: 16,
          denomination: 6,
          type: "necrotic",
          scalingMode: "none",
          scalingNumber: null,
        }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Contamination Gained",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A target fails its saving throw",
        }),
        build: {
          noeffect: true,
        },
        overrides: {
          data: {
            roll: activityRoll({ formula: "1d4", name: "Contamination Levels" }),
          },
        },
      }),
    ];
  }

}
