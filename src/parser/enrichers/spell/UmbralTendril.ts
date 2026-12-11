import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * DDB rolled the Temporary Hit Points as a second 2d8. They equal the necrotic damage dealt: the
 * slot-free Temporary Hit Points heal rolls 0 with the damage entered as its situational bonus,
 * since dnd5e cannot pass a damage total to a heal.
 */
export default class UmbralTendril extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The tendril hits: equal to the damage dealt (enter it as the situational bonus)",
        }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"], scalingMode: "none" }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
