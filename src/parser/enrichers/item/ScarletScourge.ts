import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemFeature, itemHeal, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Scarlet Scourge (The Griffon's Saddlebag: Book Two): a +1 whip that gains a charge when it hits a
 * Small or larger living creature that is not a construct, ooze, plant or undead (Siphon Blood, a
 * negative charge spend), holding up to 10 and losing them all on a short or long rest. A bonus action
 * spends them all to heal you 2 hit points each (Blood Heal, scaled to every charge the whip has).
 * Every 5 charges add 5 feet to its reach, applied by hand. It starts with no charges unless the
 * player has ticked charges used on DDB.
 */
export default class ScarletScourge extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Siphon Blood", {
        condition: "You hit a Small or larger living creature that is not a construct, ooze, plant, or undead with the whip: it gains 1 charge (up to 10). Every 5 charges add 5 feet to the whip's reach",
        charges: "-1",
      }),
      // dnd5e 6.1 rolls a use's heal from the item after the spend, so the charges spent come from
      // the scaling (kept on the chat card), capped at the charges the whip has
      itemHeal("Blood Heal", DDBEnricherData.basicDamagePart({ customFormula: "2 * @scaling", types: ["healing"] }), {
        activationType: "bonus",
        condition: "While holding the whip, speak its command word: it loses all its charges. Scale this to every charge it has",
        selfTarget: true,
        charges: "1",
        scalingMax: "@item.uses.value",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "10", [{ period: "sr", type: "loseAll" }]);
    // found without charges, but DDB's untouched record reads as full (nothing used), so a munch or
    // an untouched character's whip starts empty; a count the player ticked on DDB is kept as charges
    // used, and a re-import keeps the count in Foundry (retainUseSpent)
    const parser = this.ddbParser as DDBItem | undefined;
    const ddbUsed = parser?.isMuncher ? 0 : Number(parser?.ddbItem?.limitedUse?.numberUsed || parser?.ddbItem?.chargesUsed || 0);
    if (uses.uses) uses.uses.spent = ddbUsed > 0 ? Math.min(ddbUsed, 10) : 10;
    return uses;
  }

}
