import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch } from "../data/ActivityShapes";

export default class WitchBolt extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      splitDamage: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Ongoing Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activationPatch({
          type: this.is2014 ? "action" : "bonus",
          value: 1,
        }),
        target: {
          override: true,
          template: {
            count: "1",
            contiguous: false,
            type: "",
            size: this.is2014 ? "30" : "60",
            units: "ft",
          },
          affects: {},
        },
        build: {
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 12,
              type: "lightning",
              scalingMode: "none",
              scalingNumber: null,
            }),
          ],
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      activityMatch: "Cast",
    }];
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "spell",
      name: "witchBolt.js",
    };
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag {
    return {
      type: "spell",
      name: "witchBolt.js",
      triggerPoints: this.is2014 ? ["postActiveEffects"] : ["postAttackRoll"],
    };
  }

}
