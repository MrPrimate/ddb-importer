import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId, itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Light Sling (The Griffon's Saddlebag: Book Two): an action and the command word hurl a ball of light
 * at a point or target within 30 feet (bright light 20 feet, dim 20 more). On a hit it deals no damage
 * and sticks for up to 1 minute (Ball of Light, an attack applying the light); an unwilling creature,
 * or one wearing or carrying the object, also makes a DC 10 Dexterity save, the ball winking out on a
 * success (Unwilling Target, applying the same light on a failure). Hurling another ball or snuffing
 * it out with an action ends it (text).
 */
export default class LightSling extends DDBEnricherData {

  static BALL = "Ball of Light";

  static UNWILLING = "Ball of Light: Unwilling Target";

  // DDB's save carries no trigger or effect
  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(LightSling.BALL, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noeffect: false,
        data: {
          attack: { ability: "", type: { value: "ranged", classification: "weapon" } },
          damage: { includeBase: false, parts: [] },
          range: { value: "30", units: "ft", special: "", override: true },
          duration: activityDuration({ units: "minute", value: "1" }),
        },
        targetType: "creature",
        targetCount: "1",
      }, {
        generateAttack: true,
        generateRange: false,
        activationOverride: { type: "action", value: 1, condition: "Speak the command word and hurl a ball of light at a point or target you can see (no ammunition: leave the ammunition choice empty): on a hit it deals no damage and sticks. An unwilling creature, or an object one wears or carries, first makes the Unwilling Target save, and the light applies only on a failure. Another ball, or a creature within reach using its action to snuff it out, ends it" },
      }),
      itemProperty(LightSling.UNWILLING, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "10" },
        condition: "The ball of light hits an unwilling creature, or an object one wears or carries: on a success the ball winks out",
        range: { value: "30", units: "ft" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Light Sling: Ball of Light",
        activitiesMatch: [LightSling.BALL, LightSling.UNWILLING],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "A ball of light sticks to you, shedding bright light in a 20-foot radius and dim light for an additional 20 feet. A creature within reach can use its action to snuff it out.",
        },
        tokenChanges: [
          DDBEnricherData.ChangeHelper.upgradeChange("20", 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "token.light.dim"),
        ],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // dnd5e picks the attack's ammunition from the last choice made for that activity, else the first
    // stack it finds: the ball is no ammunition
    foundry.utils.setProperty(this.data, `flags.dnd5e.last.${itemActivityId(LightSling.BALL)}.ammunition`, "");
  }

}
