import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";

/**
 * Tablet of Reawakening (Legendary Magic Items): as an action, cast true resurrection (an hour's
 * casting otherwise; DDB's item spell or the one read from the description); the tablet then turns to dust. One use with no recovery; the parsed utility
 * stays as a fallback that spends it when the spell is not in the compendium.
 */
export default class TabletOfReawakening extends DDBEnricherData {

  static SPELL = "True Resurrection";

  static FALLBACK = "Use the Tablet";

  override get activity(): IDDBActivityData {
    return {
      name: TabletOfReawakening.FALLBACK,
      activationType: "action",
      activationCondition: "Cast true resurrection; the tablet turns to dust",
      addItemConsume: true,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: TabletOfReawakening.SPELL, charges: 1 }]);
    // the spell takes an hour to cast; the tablet casts it as an action
    setItemCastDetails(this.data, { [TabletOfReawakening.SPELL]: { activation: { type: "action", value: 1, condition: "The tablet turns to dust" } } });
    dropCastFallback(this, TabletOfReawakening.SPELL, TabletOfReawakening.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
