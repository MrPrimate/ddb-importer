import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Obojima Vocalist Arcanist, the "Vocal Casting" DDB action: after rolling a spell attack, or
 * casting a spell with a saving throw, a Charisma (Performance) check against DC 10 + the spell's
 * level doubles your proficiency bonus for that roll or DC. Only successes spend one of the three
 * uses per dawn, so the use is spent on the check and refunded by hand on a failure; the doubled
 * bonus itself stays manual.
 */
export default class VocalCasting extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityVocCafNe0",
      name: "Vocal Casting",
      activationType: "special",
      activationCondition: "You cast a spell with a saving throw or make a spell attack roll; DC 10 + the spell's level",
      targetType: "self",
      addItemConsume: true,
      data: {
        check: {
          associated: ["prf"],
          ability: "cha",
          dc: {
            calculation: "",
            formula: "",
          },
          visible: true,
        },
        duration: durationPatch({ units: "inst", override: true }),
      },
    };
  }

}
