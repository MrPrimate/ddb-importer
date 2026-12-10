import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { rangePatch } from "../data/ActivityShapes";

export default class BloodBolt extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: {
          type: "special",
          condition: "On a hit",
        },
        target: {
          prompt: false,
          affects: {
            count: "1",
            type: "self",
          },
          template: {},
        },
        build: {
          generateAttack: false,
          generateDamage: false,
          generateHealing: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "self", value: "", special: "" }),
          // a cantrip would otherwise scale the part with the damage dice
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@prof", type: "temphp", scalingMode: "none" }),
        },
      }),
    ];
  }

}
