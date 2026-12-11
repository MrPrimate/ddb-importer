import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, usesPatch } from "../../data/ActivityShapes";

export default class Rage extends DDBEnricherData {

  // DDB's lone "Rage - Bonus Damage" option restates the rage damage this feature already
  // models; a class munch would otherwise add it as a choice of one
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "self" }),
        duration: this.is2014
          ? { units: "minute", value: "1" }
          : { units: "minute", value: "10" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({
        max: `@scale.${this.classIdentifier("Barbarian")}.rages`,
        recovery: this.is2014
          ? [{ period: "lr", type: "recoverAll", formula: "" }]
          : [
            { period: "lr", type: "recoverAll", formula: "" },
            { period: "sr", type: "formula", formula: "1" },
          ],
      }),
      data: {
        name: "Rage",
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Rage",
      ignoreTransfer: true,
      // AC5e's "raging" status id; rule conditions test it as statuses.raging (Furious Flail)
      data: { statuses: ["raging"] },
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: this.is2014 ? 60 : 600,
      },
      changes: [
        DDBEnricherData.ChangeHelper.unsignedAddChange(`@scale.${this.classIdentifier("Barbarian")}.rage-damage`, 20, "system.rolls.damage.mwak.bonus"),
        DDBEnricherData.ChangeHelper.damageResistanceChange("piercing"),
        DDBEnricherData.ChangeHelper.damageResistanceChange("slashing"),
        DDBEnricherData.ChangeHelper.damageResistanceChange("bludgeoning"),
        DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("str"),
        DDBEnricherData.ChangeHelper.advantageAbilityCheckChange("str"),
      ],
      tokenMagicChanges: [
        DDBEnricherData.ChangeHelper.customChange("outline", 20, "macro.tokenMagic"),
      ],
    }];
  }

}
