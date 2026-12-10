import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class PhantomCompanionPossessCreature extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      addItemConsume: true,
      itemConsumeTargetName: "Phantom Possession",
      data: {
        range: rangePatch({ units: "ft", value: "5" }),
      },
    };
  }

}
