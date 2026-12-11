import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, targetPatch } from "../../data/ActivityShapes";

/** Bolstering Presence: at the start of your turn (no action), chosen creatures within 30 feet regain 2d6 + half your fighter level. */
export default class BolsterAllies extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "turnStart",
      activationCondition: "Start of your turn (no action required; not while Incapacitated)",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: "30", override: true }),
        target: targetPatch({ type: "ally", choice: true, override: true }),
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: `floor(@classes.${this.classIdentifier("Fighter")}.levels / 2)`, types: ["healing"] }),
      },
    };
  }

}
