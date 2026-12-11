import DDBEnricherData from "../data/DDBEnricherData";
import { freeActivityWhenCast, itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Tablet of Reawakening (Legendary Magic Items): as an action, cast true resurrection (an hour's
 * casting otherwise; DDB's item spell or the one read from the description); the tablet then turns
 * to dust. One use with no recovery. The parsed utility spends it until a cast exists, then spends nothing.
 */
export default class TabletOfReawakening extends DDBEnricherData {

  static SPELL = "True Resurrection";

  static USE = "Use the Tablet";

  override get activity(): IDDBActivityData {
    return {
      name: TabletOfReawakening.USE,
      activationType: "action",
      activationCondition: "Cast true resurrection; the tablet turns to dust",
      addItemConsume: true,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: TabletOfReawakening.SPELL, charges: 1 }]);
    // the spell takes an hour to cast; the tablet casts it as an action
    setItemCastDetails(this.data, { [TabletOfReawakening.SPELL]: { activation: actionActivation("The tablet turns to dust") } });
    freeActivityWhenCast(this.data, TabletOfReawakening.USE, TabletOfReawakening.SPELL);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }
}
