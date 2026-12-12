import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import CrookedMoonPotion from "./_CrookedMoonPotion";
import { actionActivation, activityRange, bonusActivation, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Draught of the Red Hunger (The Crooked Moon Part One): drinking (a Bonus Action) gives DDB's
 * Vampiric Touch cast at level 6 without Concentration for a minute: its first attack is part of
 * drinking, and each later attack a Bonus Action, so the cast is a Bonus Action. With Heightened
 * Potency, DDB's Gaseous Form cast (no Concentration) is also there for the minute, on yourself
 * only, out of sunlight; the spell's applied effect keeps the spell's hour, so the cast's condition
 * says to remove it when the minute ends. Both casts spend nothing once the draught is drunk (DDB's each spent a
 * potion).
 */
export default class DraughtOfTheRedHunger extends CrookedMoonPotion {

  get drinkDuration(): { value: string; units: TDurationUnit } {
    return { value: "1", units: "minute" };
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    setItemCastUses(this.data, { unlimited: ["Vampiric Touch", "Gaseous Form"] });
    setItemCastDetails(this.data, {
      "Vampiric Touch": {
        level: 6,
        ignoreProperties: ["concentration"],
        activation: bonusActivation("Make the first attack as you drink the potion, and repeat it on later turns of the minute"),
        duration: durationPatch({ units: "minute", value: "1" }),
      },
      "Gaseous Form": {
        ignoreProperties: ["concentration"],
        activation: actionActivation("Heightened Potency only: during the minute while you aren't in sunlight; revert as a Magic action. The spell's effect keeps its own hour: remove it when the minute ends"),
        duration: durationPatch({ units: "spec", value: "", special: "Until the draught's minute ends" }),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
