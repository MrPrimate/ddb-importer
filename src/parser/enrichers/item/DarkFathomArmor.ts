import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallbacks, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Dark Fathom Armor (The Griffon's Saddlebag: Book One): +1 AC (DDB's) and water breathing (by hand).
 * Once per dusk it casts black tentacles (DDB's cast) at DC 15 on a 15-foot square centered on you that
 * doesn't follow you, without Concentration, and you are immune to it.
 */
export default class DarkFathomArmor extends DDBEnricherData {

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks([{ spell: "Evard's Black Tentacles", dc: 15, period: "dusk", activation: { type: "action", value: 1, condition: "While wearing the armor: a 15-foot square centered on you, which doesn't follow you, without Concentration. You are immune to it" } }]);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.castFallbackActivities;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Evard's Black Tentacles": {
        dc: 15,
        ignoreProperties: ["concentration"],
        activation: { type: "action", value: 1, condition: "While wearing the armor: a 15-foot square centered on you, which doesn't follow you. You are immune to it" },
        range: { value: "", units: "self" },
        target: {
          affects: { count: "", type: "creature", choice: false, special: "Each creature other than you in the square" },
          template: { count: "", contiguous: false, type: "square", size: "15", width: "", height: "", units: "ft", stationary: true },
        } as Omit<I5eActivityTarget, "override">,
      },
    });
    dropCastFallbacks(this, ["Evard's Black Tentacles"]);
  }

}
