import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCheck, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Sending Stone (Acquisitions Incorporated), the franchise's single stone: it works as a sending
 * stone (cast sending) to Head Office or a secretarian, after a DC 15 Intelligence (Arcana) check to
 * establish contact, and once successfully used waits for the next dawn (the item's use, spent by
 * the cast). Rumor Mill (rank 2): a DC 15 Intelligence (History) check when the franchise begins a
 * major mission. Not the paired Sending Stones.
 */
export default class SendingStone extends DDBEnricherData {

  static SPELL = "Sending";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = [
      itemCheck("Establish Contact", {
        ability: "int", skill: "arc", dc: "15", self: true,
        condition: "Before sending: a success reaches Head Office or a secretarian with a stone of their own",
      }),
      itemCheck("Rumor Mill", {
        ability: "int", skill: "his", dc: "15", self: true, activationType: "special",
        condition: "When your franchise begins a major quest or mission: up to three rumors on a success",
      }),
    ];
    if (!shippedItemSpellNames(this).includes(SendingStone.SPELL)) {
      activities.unshift(itemCast(SendingStone.SPELL, { charges: 1 }));
    }
    return activities;
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [
      { spell: SendingStone.SPELL, charges: 1 },
    ]);
  }

  // the once-per-dawn use the text gives; DDB's live record can leave it out
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
