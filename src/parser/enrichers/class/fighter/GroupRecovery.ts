import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class GroupRecovery extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      targetType: "ally",
      activationType: "special",
      activationCondition: "You use Second Wind",
      targetCount: "max(1, @abilities.cha.mod)",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 4,
          bonus: `@classes.${this.classIdentifier("Fighter")}.levels`,
          types: ["healing"],
        }),
        target: targetPatch({
          type: "ally",
          template: templatePatch({ contiguous: false, type: "radius", size: `@scale.${this.subclassIdentifier("Banneret")}.group-recovery`, units: "ft" }),
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = this._getGeneratedUses({
      name: "Second Wind: Group Recovery",
      type: "class",
    });
    return {
      uses,
    };
  }
}
