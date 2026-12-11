import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, limitedUses, specialActivation } from "../data/ActivityShapes";

export default class SoulCage extends DDBEnricherData {

  get _stealLifeActivity(): IDDBActivityData {
    return {
      name: "Steal Life",
      addItemConsume: true,
      noSpellslot: true,
      targetSelf: true,
      overrideTarget: true,
      activationType: "bonus",
      overrideActivation: true,
    };
  }

  get _castActivity(): IDDBActivityData {
    return {
      name: "Cage Soul",
      addItemConsume: true,
      itemConsumeValue: "-6",
      noeffect: true,
    };
  }

  override get activity(): IDDBActivityData {
    return this.ddbEnricher?._originalActivity?.type === "heal"
      ? this._stealLifeActivity
      : this._castActivity;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Query Soul",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateDamage: false,
          generateConsumption: true,
          noSpellslot: true,
          noeffect: true,
          activationOverride: specialActivation("No action required"),
        },
        overrides: {
          addItemConsume: true,
        },
      },
      {
        init: {
          name: "Borrow Experience",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateDamage: false,
          generateConsumption: true,
          noSpellslot: true,
          noeffect: true,
          activationOverride: activityActivation({ type: "bonus" }),
        },
        overrides: {
          addItemConsume: true,
          targetSelf: true,
          overrideTarget: true,
        },
      },
      {
        init: {
          name: "Eyes of the Dead",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateDamage: false,
          generateConsumption: true,
          noSpellslot: true,
          noeffect: true,
          activationOverride: activityActivation({ type: "action" }),
        },
        overrides: {
          addItemConsume: true,
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "6",
        spent: 6,
      }),
    };
  }

}
