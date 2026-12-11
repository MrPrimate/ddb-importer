import { DDBEnricherData } from "../../data/_module";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { activityActivation } from "../../data/ActivityShapes";


export default class AspectOfTheWyrm extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Resistance",
      noConsumeTargets: true,
      addItemConsume: true,
      activationType: "bonus",
      targetType: "creature",
      data: {
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const spend = this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus";
    return [
      {
        action: {
          name: "Aspect of the Wyrm: Frightful Presence",
          type: "class",
          rename: ["Frightful Presence"],
        },
        overrides: {
          noConsumeTargets: true,
          addItemConsume: true,
        },
      },
      {
        init: {
          name: `Spend ${spend} to Restore Use`,
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          noeffect: true,
          activationOverride: activityActivation({
            type: "none",
          }),
          consumptionOverride: {
            targets: [
              {
                type: "itemUses",
                target: "",
                value: "-1",
                scaling: { mode: "", formula: "" },
              },
              {
                type: "itemUses",
                value: "3",
                target: spend,
                scaling: { mode: "", formula: "" },
              },
            ],
          },
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  /**
   * @returns {DDBEffectHint[]}
   */
  override get effects(): IDDBEffectHint[] {
    const resistanceEffects = ["Acid", "Cold", "Fire", "Lightning", "Poison"].map((damageType) => ({
      name: `Aspect of the Wyrm: Resistance (${damageType})`,
      activityMatch: "Resistance",
      changes: [
        DDBEnricherData.ChangeHelper.damageResistanceChange(damageType),
      ],
      options: {
        // the aura, and the resistance it grants, lasts 1 minute
        durationSeconds: 60,
      },
    }));

    const featEffect = [
      {
        name: "Aspect of the Wyrm: Frightful Presence",
        activitiesMatch: ["Aspect of the Wyrm: Frightful Presence", "Frightful Presence"],
        statuses: ["frightened"],
        options: {
          durationSeconds: 60,
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            `turn=end, savingThrow=true, saveAbility=wis, saveDC=@attributes.spell.dc, label=Frightened by ${this.data.name}`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
    return [...resistanceEffects, ...featEffect];
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
    };
  }
}
