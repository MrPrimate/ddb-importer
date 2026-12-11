import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, permanentDuration } from "../data/ActivityShapes";

/**
 * Eldritch Claw Tattoo (Tasha's Cauldron of Everything). Magical Strikes: unarmed strikes count as
 * magical and gain +1 to attack and damage, an enchantment the wearer puts on their unarmed strike.
 * Eldritch Maul: once per dawn, as a bonus action for 1 minute, melee attacks reach 15 feet and deal
 * an extra 1d6 force damage; as the official copy, a self effect adding the damage to melee weapon
 * attacks; the 15 foot reach is an AC5e range change (dnd5e has none) and in the condition.
 */
export default class EldritchClawTattoo extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      name: "Magical Strikes",
      activationType: "special",
      activationCondition: "Enchant your unarmed strike while the tattoo is on your skin",
      allowMagical: true,
      data: {
        duration: permanentDuration(),
        restrictions: {
          type: "weapon",
          allowMagical: true,
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Eldritch Maul", {
        activationType: "bonus",
        condition: "Your melee attacks with a weapon or an unarmed strike can reach a target up to 15 feet away",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        activityMatch: "Magical Strikes",
        // lasts while attuned; the description's 1 minute is Eldritch Maul's
        options: { durationSeconds: null, expiry: null },
        magicalBonus: {
          makeMagical: true,
          bonus: "1",
        },
      },
      {
        name: "Eldritch Maul",
        activityMatch: "Eldritch Maul",
        // DAE does not fill an item effect's duration from the activity
        options: { transfer: false, durationSeconds: 60 },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1d6[force]", 20, "system.rolls.damage.mwak.bonus"),
        ],
        // only AC5e's melee out-of-range check reads a reach (dnd5e has none); mwak keeps melee spells out
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("reach=15; actionType.mwak", 20, "flags.automated-conditions-5e.range"),
        ],
      },
    ];
  }

}
