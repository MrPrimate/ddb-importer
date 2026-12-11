import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class BloodBolt extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activationPatch({
          type: "special",
          condition: "On a hit",
        }),
        target: targetPatch({
          type: "self",
          count: "1",
          template: templatePatch(),
          prompt: false,
        }),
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
