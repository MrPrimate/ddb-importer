import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemUses } from "./_ItemActivities";
import { activityDuration, permanentDuration } from "../data/ActivityShapes";

/**
 * Pharazorthok Sprout (Grim Hollow Campaign Guide): a Magic action plants it in your space, and
 * while it is planted and within 30 feet of you, you have Truesight 30 feet (an applied effect in
 * place of DDB's permanent one). Anyone in its space can uproot it as a Magic action. Left in the
 * ground for 1 minute it uproots itself and becomes a Roper hostile to you and your allies (the SRD
 * summon table's entry, which this extends, keeping the roper's own disposition). The sprout becomes
 * the roper, so Growth Surge spends the item's single use; one uprooted early can be planted again.
 */
export default class PharazorthokSprout extends SRDSummonItem {

  static PLANT = "Plant Sprout";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: PharazorthokSprout.PLANT,
      activationType: "action",
      activationCondition: "Plant the sprout in the ground in your space; anyone in its space can take a Magic action to uproot it. Not once it has grown into a Roper",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return (super.additionalActivities ?? []).map((summon) => ({
      ...summon,
      build: {
        ...summon.build,
        activationOverride: {
          type: "special",
          value: null,
          condition: "The sprout is left in the ground for 1 minute: it uproots itself and becomes a Roper that is Hostile to you and your allies (the sprout is gone: delete it once the Roper is placed)",
        },
      },
      overrides: {
        ...summon.overrides,
        noConsumeTargets: false,
        addItemConsume: true,
        data: {
          ...summon.overrides?.data,
          range: { value: null, units: "spec", special: "The sprout's space", override: true },
          // the Roper the sprout becomes stays; the minute is the wait before the surge, not its duration
          duration: permanentDuration(),
        },
      },
    }));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Pharazorthok Sprout: Truesight",
      activityMatch: PharazorthokSprout.PLANT,
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.senses.ranges.truesight")],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Truesight with a range of 30 feet while the sprout is planted and within 30 feet of you. Remove this effect when you move away from it or it is uprooted.",
      },
    }];
  }

}
