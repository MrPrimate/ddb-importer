import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class DeflectAttacks extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      { action: { name: "Deflect Attack", type: "class" } },
      {
        action: { name: "Deflect Attack: Redirect Attack", type: "class" },
        overrides: {
          data: {
            damage: damagePatch({ onSave: "none" }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ignoredConsumptionActivities: ["Reduce Damage"],
      data: {
        flags: {
          ddbimporter: {
            skipScale: true,
          },
        },
      },
    };
  }

}
