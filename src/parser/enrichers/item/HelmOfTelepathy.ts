import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses, setItemSpellListAtWill } from "./_ItemActivities";

/**
 * Helm of Telepathy. Both spells are cast at save DC 13 (the 2024 text gives it once, after the
 * second name). 2014: detect thoughts is cast at will; only suggestion, cast on a creature read
 * with it, is once per dawn. The item parse reads the suggestion limit as every spell's.
 * 2024: each spell is once per dawn on its own ("that spell can't be cast from it again"), so the
 * casts take their own uses in place of DDB's shared pool of two, and the unnamed activity that
 * spent the pool goes. Without either cast (the spells compendium lacks both) the item keeps DDB's
 * pool and activity.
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
      return;
    }
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const casts = Object.values(activities).filter((activity) => activity.type === "cast");
    if (casts.length === 0) return;
    setItemCastUses(this.data, { limited: HelmOfTelepathy.SPELLS, period: "dawn" });
    for (const [id, activity] of Object.entries(activities)) {
      const spendsItemUses = (activity.consumption?.targets ?? []).some((target) => target.type === "itemUses");
      if (activity.type !== "cast" && !activity.name && spendsItemUses) delete activities[id];
    }
    if ("uses" in this.data.system) this.data.system.uses = { spent: 0, max: "", recovery: [] };
  }

}
