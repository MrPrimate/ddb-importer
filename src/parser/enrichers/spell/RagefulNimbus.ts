import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

export default class RagefulNimbus extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Attack",
          type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          noSpellslot: true,
          generateRange: true,
          generateConsumption: true,
          noeffect: true,
          // +1d8 for every two slot levels above 2nd
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "lightning", scalingMode: "half", scalingNumber: 1 }),
          ],
        },
        overrides: {
          activationType: "reaction",
          overrideActivation: true,
          data: {
            duration: durationPatch({ units: "inst", value: null }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Rageful Nimbus: Followed by Cloud",
        options: {
          durationSeconds: 60,
        },
      },
    ];
  }

}
