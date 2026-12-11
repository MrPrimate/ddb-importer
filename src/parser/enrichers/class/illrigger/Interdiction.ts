import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class Interdiction extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      // DDB carries a bogus long-rest usage limit; the actual limit is once
      // per turn, which is not a tracked resource
      data: {
        system: {
          uses: limitedUses({
            max: "",
          }),
        },
      },
    };
  }

}
