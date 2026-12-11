import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Magician's Judge (Tal'Dorei Campaign Setting Reborn): a greatsword that casts dispel magic once per
 * dawn (its own use; DDB's item spell or the one read from the description): on the target of a hit as part of the attack, or as an action on a target of
 * your choice; a check it calls for uses +3 or your spellcasting modifier, whichever is higher.
 */
export default class MagiciansJudge extends DDBEnricherData {

  static CASTS = [{
    spell: "Dispel Magic",
    activation: actionActivation("Or as part of an attack that hits, against its target; a check uses +3 or your spellcasting ability modifier, whichever is higher"),
  }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, MagiciansJudge.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
