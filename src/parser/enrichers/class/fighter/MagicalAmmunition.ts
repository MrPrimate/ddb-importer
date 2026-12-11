import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, durationPatch, limitedUses, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Arcane Archer (AU 2024): one imbued piece of ammunition per short rest, the three magical
 * properties folded onto the parent as activities instead of choice children, and the use can
 * be bought back with Second Wind.
 */
export default class MagicalAmmunition extends DDBEnricherData {

  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Darkening Ammunition",
      addItemConsume: true,
      activationType: "action",
      targetType: "creature",
      data: {
        duration: durationPatch({ units: "minute", value: "1" }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ type: "radius", size: "15", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // explicit ids: a duplicate without one derives the same "clo" id, so the second copy
      // overwrites the first
      {
        duplicate: true,
        id: "ddbMagAmmoUnlk01",
        overrides: {
          name: "Unlocking Ammunition",
          data: { duration: durationPatch({ units: "inst", value: "" }) },
        },
      },
      {
        duplicate: true,
        id: "ddbMagAmmoVine01",
        overrides: {
          name: "Vine Ammunition",
          noTemplate: true,
          targetType: "self",
          data: { duration: durationPatch({ units: "minute", value: "10" }) },
        },
      },
      {
        init: {
          name: "Restore with Second Wind",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          activationOverride: activityActivation({ type: "none" }),
          consumptionOverride: {
            scaling: { allowed: false, max: "" },
            targets: [
              { type: "itemUses", target: "", value: -1, scaling: { mode: "", formula: "" } },
            ],
          },
        },
        overrides: {
          addItemConsume: true,
          itemConsumeTargetName: "Second Wind",
          targetType: "self",
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Darkening Ammunition",
        activityMatch: "Darkening Ammunition",
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("-5", 20, "system.skills.prc.roll.bonus"),
          DDBEnricherData.ChangeHelper.signedAddChange("-5", 20, "system.skills.prc.passive"),
        ],
        options: { durationSeconds: 60 },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        spent: null,
        period: "sr",
      }),
    };
  }

}
