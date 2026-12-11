import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, optinSkillAdvantage } from "./_ItemActivities";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Dark Mantle (The Griffon's Saddlebag: Book Two): while worn, climbing costs no extra movement (a
 * climbing speed equal to your walking speed) and Strength (Athletics) checks to climb have
 * Advantage (an AC5e opt-in, or a disabled effect without AC5e). Once per dawn, an action and the
 * command word emit magical darkness in a 15-foot emanation that moves with you, for up to 1 minute
 * of concentration (a token darkness source on you).
 */
export default class DarkMantle extends DDBEnricherData {

  static AURA = "Aura of Darkness";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: DarkMantle.AURA,
      activationType: "action",
      activationCondition: "Speak the command word: magical darkness spreads 15 feet around you, moving with you and around corners. Darkvision can't see through it and nonmagical light can't illuminate it; light it overlaps from a spell of 2nd level or lower is dispelled",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      rangeSelf: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "15", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const walk = "@attributes.movement.speeds.walk";
    return [
      {
        name: "Dark Mantle: Climber",
        changes: [helper.upgradeChange(walk, 5, "system.attributes.movement.speeds.climb")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Climbing doesn't cost you extra movement." },
      },
      ...optinSkillAdvantage(
        "Dark Mantle: Climbing",
        "ath",
        "Strength (Athletics) check made to climb",
        "Advantage on Strength (Athletics) checks made to climb.",
      ),
      {
        name: "Dark Mantle: Darkness",
        activityMatch: DarkMantle.AURA,
        tokenChanges: [
          helper.overrideChange("true", 20, "token.light.negative"),
          helper.overrideChange("15", 20, "token.light.bright"),
          helper.overrideChange("15", 20, "token.light.dim"),
        ],
        options: {
          transfer: false,
          description: "Magical darkness extends 15 feet from you and moves with you. A creature with darkvision can't see through it, and nonmagical light can't illuminate it.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
