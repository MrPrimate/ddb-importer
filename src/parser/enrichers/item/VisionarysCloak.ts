import DDBEnricherData from "../data/DDBEnricherData";
import SoulbinderItem from "./_SoulbinderItem";
import { dropAutoChanges, itemFeature } from "./_ItemActivities";

/**
 * Visionary's Cloak, a Soulbinder's item (Flee, Mortals!): Advantage on initiative (DDB's) and, only
 * while the hood is up, truesight 60 feet. DDB holds the truesight on the item whatever the hood, so
 * it moves to an effect the hood action applies; lowering the hood removes it. Being unable to be
 * surprised stays in the description. Plus the Soulbinder curse.
 */
export default class VisionarysCloak extends SoulbinderItem {

  static HOOD = "Raise or Lower the Hood";

  static TRUESIGHT = "system.attributes.senses.ranges.truesight";

  override get soulbinderActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(VisionarysCloak.HOOD, {
        activationType: "action",
        condition: "With the hood up you have truesight out to 60 feet and your eyes glow a soft blue-white; to lower the hood, delete the Hood Up effect",
        effects: true,
      }),
    ];
  }

  override get soulbinderEffects(): IDDBEffectHint[] {
    return [
      {
        name: "Visionary's Cloak: Hood Up",
        activityMatch: VisionarysCloak.HOOD,
        options: {
          transfer: false,
          description: "Truesight out to 60 feet while the hood is up.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, VisionarysCloak.TRUESIGHT),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, [VisionarysCloak.TRUESIGHT]),
    };
  }

}
