import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityRange, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Wind Riders (The Griffon's Saddlebag: Book Two): boots letting you move normally in difficult
 * terrain made by strong winds (text). Once per dawn (the text's use), an action and the command word cast
 * gaseous form (DDB's cast): this version lasts up to 1 minute and you float only vertically with your
 * speed, the wind carrying you 10 feet a round (20 in a moderate or stronger wind). The parse's
 * stand-in utility for the cast is dropped.
 */
export default class WindRiders extends DDBEnricherData {

  static CONDITION = "While wearing the boots, speak their command word: you become a swirling cloud of vapor and leaves, floating only vertically with your speed. A light wind (under 10 miles per hour) carries you 10 feet a round horizontally, a moderate or stronger one 20 feet. Travelling where the leaves can't follow ends it early";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Gaseous Form": {
        activation: actionActivation(WindRiders.CONDITION),
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: true }),
        // the boots turn their wearer, not a touched creature
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
      },
    });
  }
}
