import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class RebukeInvoker extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      activationCondition: "A creature you can see within 60 ft uses a Magic action to cast a spell (+1d8 per level of the spell slot expended)",
      data: {
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

}
