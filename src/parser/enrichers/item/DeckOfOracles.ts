import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, moveItemUseToCast, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Deck of Oracles (The Book of Many Things): after a long rest, 10 minutes consulting the cards rolls
 * an omen (a d20); once in the next 8 hours, as a reaction after a creature within 60 feet makes an
 * ability check, attack roll or saving throw, it uses the omen in place of its d20 (its own use per
 * long rest). Divination from the deck once per dawn (the cast's own use).
 */
export default class DeckOfOracles extends DDBEnricherData {

  static SPELL = "Divination";

  override get activity(): IDDBActivityData {
    return {
      name: "Consult the Cards",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "When you finish a long rest: record the roll as the omen for the next 8 hours",
      // once per long rest, so the omen can't be rerolled
      noConsumeTargets: false,
      addActivityConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "8" }),
        roll: { prompt: false, visible: true, formula: "1d20", name: "Omen" },
        uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Omen", {
        activationType: "reaction",
        condition: "Immediately after a creature within 60 feet makes an ability check, attack roll or saving throw: it uses the omen in place of its d20",
        period: "lr",
        targetCreature: true,
        range: { value: "60", units: "ft" },
      }),
      ...(shippedItemSpellNames(this).includes(DeckOfOracles.SPELL) ? [] : [itemCast(DeckOfOracles.SPELL, { perPeriod: "dawn" })]),
    ];
  }

  /**
   * Divination, built or shipped, once per dawn on the cast's own use: the item-spell path moves a
   * once-per-dawn item use onto a shipped cast, leaving no item use to spend.
   */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [DeckOfOracles.SPELL] });
    moveItemUseToCast(this, DeckOfOracles.SPELL);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
