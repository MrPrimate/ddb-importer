import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The vortex's save and damage are DDB's. For each creature damaged, the caster picks another
 * creature in range (not a construct or undead) to regain half the necrotic damage rolled: a
 * slot-free heal that rolls 0, with that amount entered as its situational bonus, since dnd5e
 * cannot pass a damage total to a heal.
 */
export default class LifeDrain extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Secondary Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Half the necrotic damage rolled, for each creature damaged (enter it as the situational bonus)",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "Not a construct or undead, including you",
          template: templatePatch(),
          override: true,
        }),
        build: {
          noeffect: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"], scalingMode: "none" }),
        },
      }),
    ];
  }

}
