import DDBEnricherData from "../data/DDBEnricherData";
import { hasItemSource } from "./_ItemActivities";

/**
 * Lunar Lances (Book of Ebon Tides): weightless shadow goblin polearms that add 10 feet to your reach,
 * so each weapon's reach (5 feet, or 10 with the reach property) gains 10. A thrown spear keeps its
 * throwing range; the others lose the range value the parse read as reach. The unmunched "Lunar
 * Lances" family root is left alone, as are another book's moonlight weapons (source 160's Lunar
 * Glaive, Halberd, Lance, Quarterstaff and Spear), which the exact name hints also reach.
 */
export default class LunarLances extends DDBEnricherData {

  override get override(): IDDBOverrideData | null {
    if (String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "") === "Lunar Lances") return null;
    if (!hasItemSource(this, 151)) return null;
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[]; range?: { value?: number | null; reach?: number | null } };
        const properties = system.properties ?? [];
        const reach = (properties.includes("rch") ? 10 : 5) + 10;
        system.range = { ...(system.range ?? {}), reach, ...(properties.includes("thr") ? {} : { value: null }) };
      },
    };
  }

}
