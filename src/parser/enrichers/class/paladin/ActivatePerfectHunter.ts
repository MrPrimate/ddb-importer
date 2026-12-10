import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class ActivatePerfectHunter extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      data: {
        range: rangePatch({ units: "self" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Spend Spell Slot to Restore Use",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          noeffect: true,
          activationOverride: {
            type: "none",
            value: null,
            condition: "",
          },
          consumptionOverride: {
            targets: [
              {
                type: "itemUses",
                target: "",
                value: "-1",
                scaling: { mode: "", formula: "" },
              },
              {
                type: "spellSlots",
                value: "1",
                target: "5",
                scaling: { mode: "", formula: "" },
              },
            ],
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Perfect Hunter",
      statuses: ["invisible"],
      options: {
        durationSeconds: 600,
        description: "Devour: weapon attacks deal an extra 1d8 Necrotic damage that ignores Necrotic Resistance and Immunity. Sunder: Immunity to the Grappled, Paralyzed, and Restrained conditions. Vanish: you have the Invisible condition.",
      },
      changes: [
        DDBEnricherData.ChangeHelper.unsignedAddChange("1d8[necrotic]", 20, "system.rolls.damage.mwak.bonus"),
        DDBEnricherData.ChangeHelper.unsignedAddChange("1d8[necrotic]", 20, "system.rolls.damage.rwak.bonus"),
        DDBEnricherData.ChangeHelper.conditionImmunityChange("grappled"),
        DDBEnricherData.ChangeHelper.conditionImmunityChange("paralyzed"),
        DDBEnricherData.ChangeHelper.conditionImmunityChange("restrained"),
        // Devour's necrotic damage ignores Necrotic Resistance and Immunity
        ...DDBEnricherData.ChangeHelper.ignoreResistanceChanges("necrotic", { conditions: DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER }),
        ...DDBEnricherData.ChangeHelper.ignoreImmunityChanges("necrotic", { conditions: DDBEnricherData.ChangeHelper.WEAPON_ATTACK_FILTER }),
      ],
    }];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
