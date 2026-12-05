import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Wand of Web: Web is cast at the printed save DC (15 in 2014, 13 in 2024). DDB's shipped 2024
 * item spell carries no DC, so the cast would use the caster's own.
 */
export default class WandOfWeb extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { Web: { dc: this.is2014 ? 15 : 13 } });
  }

}
