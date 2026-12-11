import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Dark Fathom Armor (The Griffon's Saddlebag: Book One): +1 AC (DDB's) and water breathing (by hand).
 * Once per dusk it casts black tentacles (DDB's cast) at DC 15 on a 15-foot square centered on you that
 * doesn't follow you, without Concentration, and you are immune to it.
 */
export default class DarkFathomArmor extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Evard's Black Tentacles": {
        dc: 15,
        ignoreProperties: ["concentration"],
        activation: actionActivation("While wearing the armor: a 15-foot square centered on you, which doesn't follow you. You are immune to it"),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature other than you in the square",
          template: templatePatch({ count: "", contiguous: false, stationary: true, type: "square", size: "15", width: "", height: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
      },
    });
  }
}
