import { hasItemSource } from "./_ItemActivities";
import LunarWeapon from "./LunarWeapon";

/**
 * Lunar Lances (Book of Ebon Tides): weightless shadow goblin polearms that add 10 feet to your reach,
 * so each weapon's reach (5 feet, or 10 with the reach property) gains 10. A thrown spear keeps its
 * throwing range; the others lose the range value the parse read as reach. The unmunched "Lunar
 * Lances" family root is left alone. The exact name hints also reach Obojima's moonlight weapons
 * (source 160's Lunar Glaive, Halberd, Lance, Quarterstaff and Spear), which get the Lunar Weapon's
 * At Night attack.
 */
export default class LunarLances extends LunarWeapon {

  get isEbonTides(): boolean {
    return hasItemSource(this, 151);
  }

  override get activity(): IDDBActivityData | null {
    return this.isEbonTides ? null : super.activity;
  }

  override get override(): IDDBOverrideData | null {
    if (String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "") === "Lunar Lances") return null;
    if (!this.isEbonTides) return super.override;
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
