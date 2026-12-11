import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

export default class StaffOfCharming extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Auto Save vs Charmspell",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateSave: false,
          generateDamage: false,
          generateConsumption: true,
          consumeActivity: true,
          generateUses: true,
          usesOverride: limitedUses({
            max: "1",
            period: "lr",
            override: true,
          }),
        },
      },
      {
        init: {
          name: "Reflect Spell",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateSave: true,
          saveOverride: {
            ability: [""],
            dc: {
              calculation: "spellcasting",
              formula: "",
            },
          },
        },
      },
    ];
  }

}
