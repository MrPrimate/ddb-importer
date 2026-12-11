import DDBEnricherData from "../../data/DDBEnricherData";
import { usesPatch } from "../../data/ActivityShapes";

export default class StolenPower extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      // Sangromancy Dice pool: d8s equal to the Sneak Attack dice count
      uses: usesPatch({
        max: `@scale.${this.classIdentifier("Rogue")}.sneak-attack.number`,
        recovery: [{ period: "lr", type: "recoverAll", formula: "" }],
      }),
    };
  }

}
