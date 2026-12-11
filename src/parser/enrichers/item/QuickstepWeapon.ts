import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Quickstep Weapon (Book of Ebon Tides), the dagger and rapier: when a creature you can see targets you
 * with an attack, your reaction moves you to an unoccupied space within 5 feet without provoking
 * opportunity attacks, and the attack has Disadvantage if that takes you out of its reach. The
 * unmunched "Quickstep Weapon" family root keeps its parse.
 */
export default class QuickstepWeapon extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (String(foundry.utils.getProperty(this.ddbParser, "ddbName") ?? "") === "Quickstep Weapon") return [];
    const step = itemFeature("Quickstep", {
      activationType: "reaction",
      condition: "When a creature you can see targets you with an attack: move to an unoccupied space within 5 feet without provoking opportunity attacks; if that puts you out of the attacker's reach, the attack has Disadvantage",
      range: feetRange("5"),
    });
    foundry.utils.setProperty(step, "overrides.requireMagic", true);
    return [step];
  }

}
