import DDBEnricherData from "../data/DDBEnricherData";
import { ACTOR_PROF_ATTACK_BONUS, itemActivity, itemFeature } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Fourarm Bracers (The Griffon's Saddlebag: Book One): 5 charges, 1d4 + 1 back at dawn (DDB's). A Magic
 * action summons a second pair of spectral arms for 1 minute that handle objects, each carrying 10
 * pounds (Summon Arms); a charge spent as you summon them doubles that and lasts 5 minutes (Empowered
 * Arms). A Bonus Action, a command word and a charge make two Unarmed Strikes with them, each using a
 * Strength modifier of +3 and your Proficiency Bonus, 1d4 + 3 Force damage (Empowered Strike, used twice).
 */
export default class FourarmBracers extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Arms",
      activationType: "action",
      activationCondition: "Spectral arms appear below your own: they can manipulate an object, open an unlocked door or container, stow or retrieve an item from an open container or pour out a vial, each carrying up to 10 pounds",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Empowered Strike", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        activationType: "bonus",
        activationCondition: "Speak the command word and spend 1 charge: the arms make two Unarmed Strikes (roll this twice, spending the charge once)",
        data: {
          attack: {
            ability: "none",
            bonus: `3 + ${ACTOR_PROF_ATTACK_BONUS}`,
            flat: false,
            type: { value: "melee", classification: "unarmed" },
          },
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "3", type: "force" })] },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateDamage: true,
        activationOverride: { type: "bonus", value: 1, condition: "" },
        rangeOverride: feetRange("5"),
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
      itemFeature("Empowered Arms", {
        activationType: "action",
        condition: "Summon the arms with a charge: they carry twice the weight and last 5 minutes",
        charges: "1",
        duration: { value: "5", units: "minute" },
      }),
    ];
  }

}
