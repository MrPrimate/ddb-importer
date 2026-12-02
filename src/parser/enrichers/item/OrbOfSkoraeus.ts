import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Orb of Skoraeus (Bigby Presents: Glory of the Giants): a spellcasting focus; +2 to Constitution
 * saves to maintain concentration and darkvision 120 feet (DDB's, for seeing normally in magical
 * and nonmagical darkness). Abundant Components: 3 charges, all regained at dawn (kept spent across
 * a re-import); when you cast a spell holding it, each charge spent ignores up to 300 gp of the
 * spell's costly material components (the parsed activity, scaled up to 3 charges).
 */
export default class OrbOfSkoraeus extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Abundant Components",
      activationType: "special",
      activationCondition: "You cast a spell while holding the orb: each charge ignores up to 300 gp of its material components with a gold piece cost",
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "3",
      targetSelf: true,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
