import DDBEnricherData from "../data/DDBEnricherData";
import { moveItemUseToCast, setItemCastDetails, setItemCastUses, setItemSpellListAtWill } from "./_ItemActivities";

/**
 * Helm of Telepathy. Both spells are cast at save DC 13 (the 2024 text gives it once, after the
 * second name). 2014: detect thoughts is cast at will; only suggestion, cast on a creature read
 * with it, is once per dawn, from the cast's own use. The item parse reads the suggestion limit as
 * every spell's, and DDB ships it as the item's own once-per-dawn pool.
 * 2024: each spell is once per dawn on its own ("that spell can't be cast from it again"), so the
 * casts take their own uses in place of DDB's shared pool of two.
 * Either way the item keeps no uses, and the unnamed activity that spent the pool goes. Without
 * any cast (the spells compendium lacks both) the item keeps DDB's pool and activity.
 */
export default class HelmOfTelepathy extends DDBEnricherData {

  static SPELLS = ["Detect Thoughts", "Suggestion"];

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(HelmOfTelepathy.SPELLS.map((spell) => [spell, { dc: 13 }])));
    if (this.is2014) {
      setItemCastUses(this.data, { unlimited: ["Detect Thoughts"], limited: ["Suggestion"], period: "dawn" });
      setItemSpellListAtWill(this, ["Detect Thoughts"]);
    }
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const casts = Object.values(activities).filter((activity) => activity.type === "cast");
    if (casts.length === 0) return;
    if (!this.is2014) setItemCastUses(this.data, { limited: HelmOfTelepathy.SPELLS, period: "dawn" });
    for (const [id, activity] of Object.entries(activities)) {
      const spendsItemUses = (activity.consumption?.targets ?? []).some((target) => target.type === "itemUses");
      if (activity.type !== "cast" && !activity.name && spendsItemUses) delete activities[id];
    }
    // the 2014 pool is suggestion's dawn use, so a spent pool is a spent suggestion
    if (this.is2014) {
      moveItemUseToCast(this, "Suggestion");
    } else if ("uses" in this.data.system) {
      this.data.system.uses = { spent: 0, max: "", recovery: [] };
    }
  }

}
