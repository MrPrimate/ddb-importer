import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";

/**
 * Spelleater Tome (Heliana's Guide to Monster Hunting: Part 1): DDB's 8 charges (1d4 + 4 at dawn) and
 * focus stand. Living Library devours a spell scroll (2nd level or lower, Rare 5th) to store its
 * spell, up to five (seven) spells; Cast a Stored Spell spends charges equal to the spell's level (1
 * for a cantrip, scaling up to 2, or 5 at Rare) at DC 13, +5 (Rare DC 15, +7), the spell by hand.
 * Rare's Arcane Feast regains 2 charges from a spellcaster's corpse once a dawn. DDB's parse spent a
 * charge feeding the book. Its unsuffixed record reads as Uncommon.
 */
export default class SpelleaterTome extends DDBEnricherData {

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  get rare(): boolean {
    return rarityAtLeast(this.recordName, "rare", "uncommon");
  }

  override get activity(): IDDBActivityData {
    const level = this.rare ? "5th" : "2nd";
    const count = this.rare ? "seven" : "five";
    return {
      name: "Living Library",
      activationType: "action",
      activationCondition: `Give the tome a spell scroll of ${level} level or lower: it devours the scroll and stores the spell, up to ${count} spells (replace one to store another)`,
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: { value: "", units: "inst", special: "", override: true } },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const challenge = rarityValue(this.recordName, { uncommon: "save DC 13, +5 to hit", rare: "save DC 15, +7 to hit" });
    const result = [
      itemActivity("Cast a Stored Spell", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        addScalingMode: "amount",
        addScalingFormula: "1",
        // the highest spell it can store: up to 2 charges, or 5 for the Rare tome
        addConsumptionScalingMax: this.rare ? "5" : "2",
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: `While holding the book, cast a spell stored in it (${challenge}), spending charges equal to its level (1 for a cantrip)`,
        },
      }),
    ];
    if (this.rare) {
      result.push(itemFeature("Arcane Feast", {
        activationType: "minute",
        activationValue: 10,
        condition: "The book consumes the corpse of a spellcaster and regains 2 expended charges",
        charges: "-2",
        period: "dawn",
      }));
    }
    return result;
  }

}
