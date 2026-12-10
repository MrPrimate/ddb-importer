import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Heliana's Scourge Master, the "Scourge Master: Disarm" DDB action: after hitting with a whip or
 * tetherhook, a contest of your Strength or Dexterity check against the target's Strength check.
 * The target's side is the check activity's roll; yours is rolled from the sheet, so the DC stays
 * blank.
 */
export default class ScourgeMasterDisarm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityScoMDfNe0",
      activationType: "bonus",
      activationCondition: "You hit a creature with a whip or tetherhook; contest with your Strength or Dexterity check",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "spec", special: "Whip or tetherhook reach", override: true }),
        check: {
          associated: [],
          ability: "str",
          dc: {
            calculation: "",
            formula: "",
          },
        },
        duration: durationPatch({ units: "inst", override: true }),
      },
    };
  }

}
