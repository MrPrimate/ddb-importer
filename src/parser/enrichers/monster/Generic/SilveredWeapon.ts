import utils from "../../../../lib/Utils";
import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * A monster weapon named "Silvered <weapon>" (Ezmerelda's Silvered Shortsword, the inquisitors'
 * Silvered Longsword). The parser takes the weapon's properties from the base weapon, so the
 * Silvered property dnd5e reads to bypass "nonmagical attacks that aren't silvered" is added here.
 */
export default class SilveredWeapon extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const document = enricher.data;
        if (document.type !== "weapon") return;
        document.system.properties = utils.addToProperties(document.system.properties, "sil");
      },
    };
  }

}
