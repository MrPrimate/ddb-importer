import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";

/**
 * Abjurer's Bangle (The Griffon's Saddlebag: Book Two), one record per rarity: a bracelet clasped
 * on yourself or a willing creature within reach as an action. Its ward has 30, 75 or 120 hit
 * points, the item's uses: the wearer's reaction when it takes damage spends one per point taken
 * (consumption scaling), excess carrying over. At 0 the bangle becomes nonmagical. The root record
 * ("Varies") names no ward, so it keeps only the clasp.
 */
export default class AbjurersBangle extends DDBEnricherData {

  static WARD_HP: Record<string, string> = { "Uncommon": "30", "Rare": "75", "Very Rare": "120" };

  get wardHP(): string | null {
    const match = (/\((Uncommon|Rare|Very Rare)\)$/).exec(this.ddbParser?.originalName ?? this.name);
    return match ? AbjurersBangle.WARD_HP[match[1]] : null;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Clasp or Remove",
      activationType: "action",
      activationCondition: "Yourself or a willing creature within your reach",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const hp = this.wardHP;
    if (!hp) return [];
    const ward = itemFeature("Ward Takes the Damage", {
      activationType: "reaction",
      charges: "1",
      condition: "The wearer takes damage and speaks the command word: spend one per point of damage the ward takes; any excess carries over, and at 0 the bangle becomes nonmagical",
    });
    ward.overrides = { ...ward.overrides, addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: hp };
    return [ward];
  }

  override get override(): IDDBOverrideData | null {
    const hp = this.wardHP;
    return hp ? itemUses(this, hp) : null;
  }

}
