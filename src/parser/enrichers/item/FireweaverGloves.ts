import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemFeature, setItemCastDetails } from "./_ItemActivities";

/**
 * Fireweaver Gloves (The Griffon's Saddlebag: Book One): produce flame at will from the gloves (DDB's
 * cast, +5 to hit), lasting 1 hour; its flame can be set at your feet and picked back up. You can hold
 * and sculpt small nonmagical flames (Sculpt Flames). Taking Fire damage, a Reaction reduces it by
 * 1d8 + 2 with a free hand (Fire Ward).
 */
export default class FireweaverGloves extends DDBEnricherData {

  static CAST_CONDITION = "While wearing the gloves: the spell lasts 1 hour. You can set its flame on the ground at your feet (no action required), where it burns out after 1 minute unless you pick it back up as a Magic action within 5 feet; until then you can't hurl it";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Sculpt Flames",
      activationType: "special",
      activationCondition: "Hold the spell's flame or a small nonmagical one (a candle or torch) as a tangible object and sculpt it like clay: it keeps its form for 1 minute. A carried nonmagical flame burns for 1 hour, and burns out if dropped or thrown",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: { value: "1", units: "minute", special: "", override: true } } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Fire Ward", {
        activationType: "reaction",
        condition: "You take Fire damage while wearing the gloves and have a free hand: reduce the damage by the roll",
        roll: { formula: "1d8 + 2", name: "Damage Reduced" },
      }),
      ...castFallbacks([{ spell: "Produce Flame", activationType: "bonus", condition: FireweaverGloves.CAST_CONDITION }]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Produce Flame": {
        attack: 5,
        duration: { value: "1", units: "hour", special: "" },
        activation: { type: "bonus", value: 1, condition: FireweaverGloves.CAST_CONDITION },
      },
    });
    dropCastFallbacks(this, ["Produce Flame"]);
  }

}
