import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Portfolio Keeper (Acquisitions Incorporated): imported as a wondrous item, not a container
 * (NON_CONTAINERS), since it holds only business cards. Reading a stored card is a bonus action.
 * Cards of Sending (rank 3): cast sending through your sending stone to anyone holding one of your
 * cards, usable again at dawn seven days later (the item's 7 uses regaining one each dawn, all
 * spent by the cast). Charming Introduction (rank 4): charm person (save DC 15) on a humanoid you
 * hand a card to, with no stated limit. The cards that let others contact you are by hand.
 */
export default class PortfolioKeeper extends DDBEnricherData {

  static SENDING = "Sending";

  static CHARM = "Charm Person";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const activities = [
      itemFeature("Read a Card", {
        activationType: "bonus",
        condition: "The details and sketch of someone you have met",
      }),
    ];
    if (!shipped.includes(PortfolioKeeper.SENDING)) activities.push(itemCast(PortfolioKeeper.SENDING, { charges: 1 }));
    if (!shipped.includes(PortfolioKeeper.CHARM)) activities.push(itemCast(PortfolioKeeper.CHARM, { dc: 15 }));
    return activities;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [
      { spell: PortfolioKeeper.SENDING, charges: "@item.uses.max" },
    ]);
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith(PortfolioKeeper.CHARM)) continue;
      // no stated limit: a shipped cast spends nothing either
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", []);
      foundry.utils.setProperty(activity, "spell.challenge", { save: "15", attack: null, override: true });
    }
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1" }]);
  }

}
