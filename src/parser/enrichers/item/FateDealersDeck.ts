import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Fate Dealer's Deck (The Book of Many Things), the root and its +1 to +3 records (the hint): DDB's
 * spell attack and save DC bonuses and focus are kept. As an action, draw a card: expend and roll one
 * of your Hit Dice (the largest; `@consumed.hd`) and add the deck's bonus; one creature you can see
 * within 30 feet takes that much radiant damage or regains that many hit points (two activities).
 * The root's bonus depends on its rarity: it adds none, and its condition says so.
 */
export default class FateDealersDeck extends DDBEnricherData {

  get bonus(): number {
    const parser = this.ddbParser as { ddbName?: string; originalName?: string } | undefined;
    const match = (/\+(\d)/).exec(parser?.ddbName ?? parser?.originalName ?? this.name);
    return match ? Number(match[1]) : 0;
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const formula = this.bonus ? `@consumed.hd + ${this.bonus}` : "@consumed.hd";
    const condition = `While holding the deck: one creature you can see${this.bonus ? "" : "; add the deck's bonus by its rarity"}`;
    const common = {
      activationType: "action" as const,
      activationCondition: condition,
      noConsumeTargets: true,
      additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: "1", scaling: { mode: "", formula: "" } }] as I5eConsumptionTarget[],
      targetType: "creature",
      targetCount: "1",
    };
    return [
      itemActivity("Deal Fate: Harm", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        ...common,
        data: {
          range: { value: "30", units: "ft", special: "", override: true },
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: formula, type: "radiant" })] },
        },
      }),
      itemActivity("Deal Fate: Mend", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        ...common,
        data: {
          range: { value: "30", units: "ft", special: "", override: true },
          healing: DDBEnricherData.basicDamagePart({ customFormula: formula, type: "healing" }),
        },
      }),
    ];
  }

}
