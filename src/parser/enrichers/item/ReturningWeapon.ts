import DDBEnricherData from "../data/DDBEnricherData";
import { utils } from "../../../lib/_module";

/**
 * Returning Weapon (Eberron: Forge of the Artificer), one record per thrown weapon: +1 (DDB's
 * modifiers), and it returns to the hand after a ranged attack: dnd5e's Returning property, which the
 * official enchantment adds and DDB's record lacks.
 */
export default class ReturningWeapon extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        // DDB's own name, so a dagger nicknamed "Returning Dagger" gains nothing
        const ddbName = String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "");
        if (enricher.data.type !== "weapon" || !ddbName.includes("Returning ")) return;
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "ret");
      },
    };
  }

}
