import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, targetPatch } from "../../data/ActivityShapes";

/** Obojima paladin: extending Shielding Spirit costs a spell slot and covers one creature within 10 feet per slot level. */
export default class ShieldingSpiritShieldAllies extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You halve damage from a Dexterity saving throw with Shielding Spirit",
      addConsumptionScalingMax: "9",
      additionalConsumptionTargets: [
        {
          type: "spellSlots",
          value: "1",
          target: "1",
          scaling: { mode: "level" },
        },
      ],
      data: {
        range: rangePatch({ units: "ft", value: "10", override: true }),
        target: targetPatch({
          type: "creature",
          count: "@scaling",
          choice: true,
          override: true,
        }),
      },
    };
  }

}
