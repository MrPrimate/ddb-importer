import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Overshield (The Griffon's Saddlebag: Book One): +1 AC on top of the Shield's bonus (DDB's), +2 while
 * you have Temporary Hit Points (a second +1 gated on them). Once per dawn a Magic action gives 1d6 + 8
 * Temporary Hit Points (Heroic Resolve, DDB's use).
 */
export default class Overshield extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Heroic Resolve",
      activationType: "action",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "8", type: "temphp" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const change = helper.unsignedAddChange("1", 18, "system.attributes.ac.bonus");
    change.conditions = helper.conditions([{ k: "attributes.hp.temp", o: "gt", v: 0 }]);
    return [{
      name: "Overshield: Heroic Glow",
      changes: [change],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "While you have Temporary Hit Points the Shield glows blue and its extra bonus to AC becomes +2.",
      },
    }];
  }

}
