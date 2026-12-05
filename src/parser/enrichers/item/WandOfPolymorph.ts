import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges } from "./_ItemActivities";

/** Wand of Polymorph: Polymorph for 1 charge at DC 15; DDB's 2024 item spell costs all 7. */
export default class WandOfPolymorph extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Polymorph", charges: 1, dc: 15 }]);
  }

}
