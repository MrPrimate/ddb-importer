import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Spell Bottle (Explorer's Guide to Wildemount): stores one spell of up to 5th level, cast from it by
 * whoever holds it. While empty, a reaction opens it at a creature casting a spell within 60 feet:
 * a spell of 3rd level or lower is caught; a higher one needs an Intelligence check, DC 10 + the
 * spell's level. The stored spell is the DM's, so the cast stays in the description.
 */
export default class SpellBottle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Catch Spell",
      activationCondition: "While holding the empty bottle, you see a creature casting a spell within 60 feet. A spell of 4th level or higher needs an Intelligence check, DC 10 + the spell's level",
      noTemplate: true,
      targetType: "creature",
      targetCount: 1,
      data: {
        range: feetRange("60"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Interrupt Check", type: DDBEnricherData.ACTIVITY_TYPES.CHECK },
        build: {
          generateCheck: true,
          generateConsumption: false,
          generateActivation: true,
          activationOverride: { type: "special", value: null, condition: "Catching a spell of 4th level or higher: DC 10 + the spell's level" },
          checkOverride: { ability: "int", associated: [], dc: { calculation: "", formula: "" } },
        },
        overrides: {
          noConsumeTargets: true,
          noTemplate: true,
          noeffect: true,
          targetSelf: true,
          rangeSelf: true,
        },
      },
    ];
  }

}
