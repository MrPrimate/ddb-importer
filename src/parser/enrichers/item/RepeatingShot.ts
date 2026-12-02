import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Repeating Shot (Eberron: Forge of the Artificer), one record per weapon: +1 on ranged attacks (DDB's
 * modifiers), and the weapon ignores the Loading property, which the official enchantment removes;
 * DDB's record keeps it. The ammunition it makes for itself is by hand.
 */
export default class RepeatingShot extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        // DDB's own name, so a weapon nicknamed "Repeating Shot ..." keeps its Loading
        const ddbName = String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "");
        if (enricher.data.type !== "weapon" || !ddbName.startsWith("Repeating Shot")) return;
        const system = enricher.data.system as { properties?: string[] };
        system.properties = (system.properties ?? []).filter((property) => property !== "lod");
      },
    };
  }

}
