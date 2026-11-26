import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The wave's save and damage are DDB's. If it damages a Small or larger creature, one creature in
 * the emanation regains half the damage roll: a slot-free heal that rolls 0, with that amount
 * entered as its situational bonus, since dnd5e cannot pass a damage total to a heal.
 */
export default class CrimsonHarvest extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Harvest Healing",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: { type: "special", value: 1, condition: "The wave damaged a Small or larger creature: half the damage roll (enter it as the situational bonus)" },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "A creature you can see within the emanation" }, template: {} },
        build: {
          noeffect: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"], scalingMode: "none" }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
