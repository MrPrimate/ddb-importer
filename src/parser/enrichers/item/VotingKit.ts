import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Voting Kit (Acquisitions Incorporated): imported as a wondrous item, not a container
 * (NON_CONTAINERS), since its extradimensional space holds only one tool kit. Stashing or removing
 * the kit is a bonus action; the kit casts charm person (save DC 15) once per dawn, the item's use.
 * A searcher's DC 20 check to find the hidden kit is the DM's.
 */
export default class VotingKit extends DDBEnricherData {

  static SPELL = "Charm Person";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = [
      itemFeature("Stash a Tool Kit", {
        activationType: "bonus",
        condition: "Place a tool kit you are proficient with into the kit, or remove it",
      }),
    ];
    if (!shippedItemSpellNames(this).includes(VotingKit.SPELL)) {
      activities.push(itemCast(VotingKit.SPELL, { charges: 1, dc: 15 }));
    }
    return activities;
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [
      { spell: VotingKit.SPELL, charges: 1, dc: 15 },
    ]);
  }

  // the once-per-dawn use the text gives; DDB's live record can leave it out
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
