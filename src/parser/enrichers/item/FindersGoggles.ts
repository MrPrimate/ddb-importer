import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, itemCheck, setItemCastDetails } from "./_ItemActivities";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Finder's Goggles: +1d4 on Wisdom (Insight) checks (DDB's modifier). Once per dawn, an action
 * examines an object with a Wisdom (Insight) check against DC 13 + the days since a creature last
 * touched it (the card shows no DC, as a fixed 13 would show a wrong success); on a success you learn its type and can at once cast locate creature from the
 * goggles to find it. The check has the dawn use, its own (DDB's live record carries no item uses,
 * and the text-limit parse gives the check one anyway), and the item keeps none. The cast that
 * follows (DDB's item spell or the one read from the description) is free: DDB ships the spell with
 * a dawn use of its own, which the cleanup clears. The
 * parsed utility (a day long, at touch) is replaced.
 */
export default class FindersGoggles extends DDBEnricherData {

  static SPELL = "Locate Creature";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Read the Aura", {
        ability: "wis",
        skill: "ins",
        // the DC grows with the days since contact, so the card shows none rather than a wrong pass
        dc: "",
        self: true,
        period: "dawn",
        condition: "Examine an object; the DC is 13 + the number of days since a creature last touched it",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      [FindersGoggles.SPELL]: {
        activation: { type: "special", value: null, condition: "Part of a successful Read the Aura check, immediately after it, to find that creature" },
      },
    });
    const activities = data.system?.activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== FindersGoggles.SPELL) continue;
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", []);
    }
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
