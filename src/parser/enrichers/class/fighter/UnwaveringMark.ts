import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, specialActivation, usesPatch } from "../../data/ActivityShapes";

export default class UnwaveringMark extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Mark Target",
      activationType: "special",
      addItemConsume: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Bonus Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateConsumption: false,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          generateDamage: true,
          activationOverride: specialActivation(),
        },
        overrides: {
          data: {
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  customFormula: `@classes.${this.classIdentifier("Fighter")}.levels / 2`,
                  types: DDBEnricherData.allDamageTypes(),
                }),
              ],
            }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Unwavering Mark",
        statuses: ["Marked"],
        options: {
          expiry: "sourceEnd",
          description: `Disadvantage on attack rolls against targets other than you until the end of your next turn`,
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("!workflow.target.getName('@token.name')", 20, "flags.midi-qol.disadvantage.attack.all"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          uses: usesPatch({
            max: "max(1, @abilities.str.mod)",
          }),
        },
      },
    };
  }

}
