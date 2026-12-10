import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Lightscreen Hover Boots (The Griffon's Saddlebag: Book Two): a bonus action clicks the heels to
 * hover 1 foot up at walking speed, shedding bright light 5 feet and dim 5 more (Hover, DDB's bonus
 * action utility, with the light). An action brightens it to 40 and 40 more until the end of your
 * turn and moves you up to your walking speed across any surface without opportunity attacks,
 * leaving a 10-foot-tall wall of solid light along the path until the start of your next turn
 * (Lightscreen Dash). That can't be used again for 1d4 hours: a single use with no rest period,
 * restored by hand.
 */
export default class LightscreenHoverBoots extends DDBEnricherData {

  static HOVER = "Hover";

  static DASH = "Lightscreen Dash";

  override get activity(): IDDBActivityData {
    return {
      name: LightscreenHoverBoots.HOVER,
      activationType: "bonus",
      activationCondition: "Click your heels together: hover 1 foot off the floor, moving at your walking speed",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      noeffect: false,
      data: {
        duration: specialDuration("Until you stop hovering"),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(LightscreenHoverBoots.DASH, {
        activationType: "action",
        condition: "Speak the command word: move up to your walking speed across any horizontal or vertical surface without provoking opportunity attacks. At the end, the trail becomes a translucent wall of light up to 10 feet tall (immune to damage and dispel magic, destroyed by disintegrate) until the start of your next turn; creatures in its path are pushed to a side of your choice",
        charges: "1",
        duration: { value: "", units: "spec", special: "Until the end of your turn" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Lightscreen Hover Boots: Hover",
        activityMatch: LightscreenHoverBoots.HOVER,
        // without an expiry the description parse would read the wall's "start of your next turn"
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Hovering 1 foot off the floor on a plume of blue light." },
        tokenChanges: [
          DDBEnricherData.ChangeHelper.upgradeChange("5", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.overrideChange("#4fa3ff", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.4", 20, "token.light.alpha"),
        ],
      },
      {
        name: "Lightscreen Hover Boots: Lightscreen",
        activityMatch: LightscreenHoverBoots.DASH,
        // this turn's end: a duration as well would carry it to the end of the next one
        options: { transfer: false, durationSeconds: null, expiry: "turnEnd", description: "The boots shine brightly until the end of your turn." },
        tokenChanges: [
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("80", 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.overrideChange("#4fa3ff", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.4", 20, "token.light.alpha"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
