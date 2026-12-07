import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemUses, setItemCastDetails } from "./_ItemActivities";

/**
 * Wind Riders (The Griffon's Saddlebag: Book Two): boots letting you move normally in difficult
 * terrain made by strong winds (text). Once per dawn (the text's use), an action and the command word cast
 * gaseous form (DDB's cast): this version lasts up to 1 minute and you float only vertically with your
 * speed, the wind carrying you 10 feet a round (20 in a moderate or stronger wind). The parse's
 * stand-in utility for the cast is dropped; a fallback replaces the cast when the spell is missing.
 */
export default class WindRiders extends DDBEnricherData {

  static CONDITION = "While wearing the boots, speak their command word: you become a swirling cloud of vapor and leaves, floating only vertically with your speed. A light wind (under 10 miles per hour) carries you 10 feet a round horizontally, a moderate or stronger one 20 feet. Travelling where the leaves can't follow ends it early";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const fallbacks = castFallbacks([{ spell: "Gaseous Form", charges: 1, condition: WindRiders.CONDITION }]);
    for (const fallback of fallbacks) {
      foundry.utils.setProperty(fallback, "overrides.data.duration", { value: "1", units: "minute", special: "", concentration: true, override: true });
    }
    return fallbacks;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Gaseous Form": {
        activation: { type: "action", value: 1, condition: WindRiders.CONDITION },
        duration: { value: "1", units: "minute", special: "", concentration: true },
        // the boots turn their wearer, not a touched creature
        range: { value: "", units: "self" },
        target: {
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as Omit<I5eActivityTarget, "override">,
      },
    });
    dropCastFallbacks(this, ["Gaseous Form"]);
  }

}
