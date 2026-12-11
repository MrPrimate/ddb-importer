import DDBEnricherData from "../../data/DDBEnricherData";
import { specialActivation } from "../../data/ActivityShapes";

export default class DeflectingShroud extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Bonus Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          noeffect: true,
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          generateActivation: true,
          generateDamage: true,
          activationOverride: specialActivation("Use Arcane Deflection"),
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `floor(@classes.${this.classIdentifier("Wizard")}.levels / 2)`,
              types: ["force"],
            }),
          ],
        },
        overrides: {
        },
      },
    ];
  }


}
