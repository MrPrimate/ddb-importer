import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class FistOfUnbrokenAir extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      addScalingMode: "amount",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "(@scaling +2)d10",
              type: "bludgeoning",
            }),
          ],
        }),
      },
    };
  }

}
