import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class ElementalEpitome extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Elemental Attunement Effects",
      activationType: "special",
      activationCondition: "Become Elementally Attuned",
      targetType: "self",
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Elemental Epitome Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          generateTarget: false,
          generateRange: false,
          damageParts: [
            DDBEnricherData.basicDamagePart({ customFormula: `@scale.${this.classIdentifier("Monk")}.die`, types: ["acid", "cold", "fire", "lightning", "thunder"] }),
          ],
        },
        overrides: {
          data: {
            target: {
              affects: {
                count: "1",
                type: "creature",
              },
            },
            range: rangePatch({ units: "self" }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const resistance = ["acid", "cold", "fire", "lightning", "thunder"].map((element) => {
      return {
        name: `${utils.capitalize(element)} Resistance`,
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange(element),
        ],
        activityMatch: "Elemental Attunement Effects",
      };
    });
    const speed = {
      name: "Step of the Wind Bonus",
      changes: [
        DDBEnricherData.ChangeHelper.unsignedAddChange("20", 20, "system.attributes.movement.speeds.walk"),
      ],
      activityMatch: "Elemental Attunement Effects",
    };
    return [
      ...resistance,
      speed,
    ];
  }

}
