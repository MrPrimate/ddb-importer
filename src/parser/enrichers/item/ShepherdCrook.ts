import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Shepherd Crook (Obojima: Tales from the Tall Grass): a reach weapon. As a Bonus Action you can make a
 * contested Strength check against a creature within range, moving it to an unoccupied space within 5
 * feet of you on a success. Hook is that check, beside the weapon attack, at the crook's 10-foot reach.
 */
export default class ShepherdCrook extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const hook = itemCheck("Hook", {
      ability: "str",
      dc: "",
      activationType: "bonus",
      condition: "A contest of Strength checks: the button rolls for your own token (a GM clicking it rolls for the targeted creature), and the other side rolls from its sheet; if you win, move it to an unoccupied space within 5 feet of you",
    });
    foundry.utils.setProperty(hook, "overrides.data.range", { value: "10", units: "ft", special: "", override: true });
    return [hook];
  }

}
