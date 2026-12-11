import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Mirrorlight Piercer (The Griffon's Saddlebag: Book One): a +2 spear with the Light property (DDB's).
 * Holding it in one hand with the other free, a Magic action creates a projection of it in that hand
 * for 1 minute, letting you attack once with either as part of the action (Create a Projection). While
 * it lasts both shed Bright Light in 10 feet and Dim Light 10 feet beyond.
 */
export default class MirrorlightPiercer extends WeaponProperties {

  static PROJECTION = "Create a Projection";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature(MirrorlightPiercer.PROJECTION, {
        activationType: "action",
        condition: "Hold the spear in one hand with the other free and speak the command word: a projection with the spear's statistics appears in your free hand, and you can make one attack roll with either as part of this action. A thrown projection vanishes after the attack and reforms in your hand. It ends early if you dismiss it as a Bonus Action or another creature holds it; while you drop or stow the spear it disappears until you hold the spear again",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Mirrorlight Piercer: Projection",
      activityMatch: MirrorlightPiercer.PROJECTION,
      tokenChanges: [
        helper.upgradeChange(10, 20, "token.light.bright"),
        helper.upgradeChange(20, 20, "token.light.dim"),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "The spear and its projection shed Bright Light in a 10-foot radius and Dim Light for an additional 10 feet.",
      },
    }];
  }

}
