import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Heliana's Spray 'n' Pray, the "Spray 'n' Pray: Tommybow/Magitech Firearm Bonus Attack" DDB
 * action: after the Attack action with a tommybow or magitech firearm, one or two more attacks with
 * it, at -5 each when there are two. Neither adds a positive ability modifier to damage, so the
 * damage rule subtracts `@mod`, the rolled attack's own modifier, and `max` keeps a negative one.
 * Nothing marks an attack as one of these bonus attacks, so both effects cover every tommybow or
 * magitech attack until the end of the turn; a later Attack action that turn (Action Surge) needs
 * the effect removed first.
 */
export default class SprayNPrayTommybowMagitechFirearmBonusAttack extends DDBEnricherData {

  static BASE_ITEMS = [
    "handtommybow",
    "lighttommybow",
    "heavytommybow",
    "magitechblunderbuss",
    "magitechmusket",
    "magitechpistol",
    "magitechrevolver",
    "magitechrifle",
  ];

  static get WEAPON_FILTER(): IEffectChangeFilter {
    return { k: "item.type.baseItem", o: "in", v: SprayNPrayTommybowMagitechFirearmBonusAttack.BASE_ITEMS };
  }

  override get activity(): IDDBActivityData {
    return {
      name: "One Attack",
      activationCondition: "After you take the Attack action with a tommybow or magitech firearm",
      targetType: "self",
      data: {
        duration: durationPatch({ units: "turn", value: "1", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Two Attacks",
        },
      },
    ];
  }

  #damageChange(): IActiveEffectChangeData {
    return DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "-max(0, @mod)", {
      conditions: [SprayNPrayTommybowMagitechFirearmBonusAttack.WEAPON_FILTER],
    });
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Spray 'n' Pray: One Attack",
        activityMatch: "One Attack",
        options: {
          expiry: "turnEnd",
          description: "No ability modifier on the damage of the bonus attack, unless it is negative. Remove this effect before any further attacks this turn.",
        },
        changes: [this.#damageChange()],
      },
      {
        name: "Spray 'n' Pray: Two Attacks",
        activityMatch: "Two Attacks",
        options: {
          expiry: "turnEnd",
          description: "-5 to both bonus attack rolls, and no ability modifier on their damage unless it is negative. Remove this effect before any further attacks this turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "-5", {
            conditions: [SprayNPrayTommybowMagitechFirearmBonusAttack.WEAPON_FILTER],
          }),
          this.#damageChange(),
        ],
      },
    ];
  }

}
