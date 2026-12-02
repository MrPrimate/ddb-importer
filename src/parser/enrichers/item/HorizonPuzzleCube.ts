import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Horizon Puzzle Cube (Bigby Presents: Glory of the Giants): solving it takes 30 minutes and a DC 25
 * Intelligence (Investigation) check, opening a portal to Horizon's Edge for 10 minutes; the portal
 * and the cube's other workings are narrative.
 */
export default class HorizonPuzzleCube extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCheck("Solve the Cube", {
        ability: "int",
        skill: "inv",
        dc: "25",
        activationType: "minute",
        activationValue: 30,
        condition: "On a success, a two-way 30-foot-diameter portal to Horizon's Edge opens before you for 10 minutes (it doesn't work on Horizon's Edge)",
        self: true,
      }),
    ];
  }

}
