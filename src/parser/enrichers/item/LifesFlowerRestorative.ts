import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Life's Flower Restorative (The Griffon's Saddlebag: Book Two, a prosthetic limb): 10 flowers,
 * regrowing 1d6 + 4 at dawn. Regaining hit points from a spell or magical effect, you can spend any
 * number of flowers for 5 more hit points each (Flowering Restoration, scaling by flower, its formula
 * capped at half your hit point maximum). Starting your turn at 0 hit points with 3 or more
 * flowers, you can spend 3 to regain 5 hit points (DDB's heal, Last Bloom), once per dawn.
 */
export default class LifesFlowerRestorative extends DDBEnricherData {

  static heal(name: string, options: Parameters<typeof itemProperty>[2], formula: string): IDDBAdditionalActivity {
    const activity = itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      selfTarget: true,
      noeffect: true,
      data: { duration: instantDuration() },
      ...options,
    });
    return {
      ...activity,
      build: {
        ...activity.build,
        generateHealing: true,
        healingPart: DDBEnricherData.basicDamagePart({ customFormula: formula, types: ["healing"] }),
      },
    };
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      LifesFlowerRestorative.heal("Flowering Restoration", {
        condition: "You regain hit points from a spell or magical effect: spend any number of flowers for 5 extra hit points each. Use it after that healing is applied: it can't restore you above half your hit point maximum, so spend only the flowers needed (any over the cap are wasted)",
        charges: "1",
        scalingMax: "10",
        // the half-maximum cap, read after the triggering healing has landed
      }, "min(5 * @scaling, max(0, floor(@attributes.hp.max / 2) - @attributes.hp.value))"),
      LifesFlowerRestorative.heal("Last Bloom", {
        condition: "You start your turn with 0 hit points while the prosthetic has 3 or more flowers",
        charges: "3",
        uses: limitedUses({ max: "1", period: "dawn" }),
      }, "5"),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d6 + 4" }]);
  }

}
