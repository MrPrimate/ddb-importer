import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Familiar's Collar (Obojima: Tales from the Tall Grass): while a friendly beast wears it, you can
 * cast Control Animal at will, targeting only the creature wearing the collar. The parse had a bare
 * utility; the cast is free and its condition names the target.
 */
export default class FamiliarsCollar extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const cast = itemCast("Control Animal");
    return [
      {
        ...cast,
        overrides: {
          ...cast.overrides,
          // the spell's own casting time (an action), with the collar's limit on its target
          data: { activation: actionActivation("Only the friendly beast wearing the collar") },
        },
      },
    ];
  }

}
