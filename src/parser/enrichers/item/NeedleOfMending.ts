import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Needle of Mending (Explorer's Guide to Wildemount): a magic dagger (+1, DDB's) that a bonus action
 * and command word turn into a sewing needle and back; while holding it, an action casts the
 * mending cantrip at will (the spell's own casting time is a minute).
 */
export default class NeedleOfMending extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes("Mending")) return [];
    return [itemCast("Mending")];
  }

  // "you can use an action to cast the mending cantrip": the spell itself takes a minute
  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      Mending: { activation: { type: "action", value: 1, condition: "While holding the needle" } },
    });
  }

}
