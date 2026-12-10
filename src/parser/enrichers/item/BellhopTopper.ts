import DDBEnricherData from "../data/DDBEnricherData";
import { freeActivityWhenCast, itemCastSpellName, itemUses, setItemCastCharges } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Bellhop Topper (The Griffon's Saddlebag: Book Two): 3 charges, regaining 1d3 at dawn. An action and
 * a charge toss the hat down as an opaque floating disk that stays within 10 feet of you: the item's
 * floating disk cast spends the charge, and the toss describes it (spending it only without a cast).
 */
export default class BellhopTopper extends DDBEnricherData {

  /** DDB's 2014 printing, and the 2024 name a description-parsed cast can link to. */
  static SPELLS = ["Tenser's Floating Disk", "Floating Disk"];

  override get activity(): IDDBActivityData {
    return {
      name: "Toss the Hat",
      activationCondition: "Speak the command word and toss the hat into an unoccupied space within 5 feet: an opaque floating disk that stays within 10 feet of you",
      overrideActivation: true,
      addItemConsume: true,
      primaryOnly: true,
      noTemplate: true,
      overrideTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "1" }),
        target: {
          override: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, BellhopTopper.SPELLS.map((spell) => ({ spell, charges: 1 })));
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || !BellhopTopper.SPELLS.includes(itemCastSpellName(activity))) continue;
      // the hat lands within 5 feet, not the spell's 30
      activity.range = { value: "5", units: "ft", special: "", override: true } as I5eActivity["range"];
    }
    // the cast spends the charge; the utility then only describes it
    for (const spell of BellhopTopper.SPELLS) freeActivityWhenCast(this.data, "Toss the Hat", spell);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
