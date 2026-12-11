import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Chime of Exile (Vecna: Eve of Ruin): while holding it, cast banishment (DC 20) as an action once per
 * dawn (its own use; the cast is DDB's item spell or the one read from the description); a target
 * with 50 hit points or fewer automatically fails its save.
 */
export default class ChimeOfExile extends DDBEnricherData {

  static CASTS = [{
    spell: "Banishment",
    dc: 20,
    activation: actionActivation("A target with 50 hit points or fewer automatically fails its saving throw"),
  }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, ChimeOfExile.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
