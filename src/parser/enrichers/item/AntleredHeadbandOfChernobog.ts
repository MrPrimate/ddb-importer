import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, setItemCastDetails } from "./_ItemActivities";
import { wornMeleeAttack } from "./_NorthlandsItems";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Antlered Headband of Chernobog (Northlands Worldbook).
 * - Devil's Sight: Darkvision 120 feet; seeing through magical darkness is by hand.
 * - Antler Charge: a melee weapon attack with the antlers (Strength, your Proficiency Bonus), 1d10 +
 *   Strength Piercing, in place of DDB's save, which carried the antler damage. The antlers' Push
 *   mastery (15 feet with Weapon Mastery) is by hand.
 * - Charging Fear: after moving 15 feet in a straight line before dealing antler damage, a DC 15
 *   Charisma save or Frightened for 1 minute, repeating the save at the end of each of its turns.
 * - DDB's Darkness (1 charge) and Dominate Monster (3 charges) casts stand; Dominate Monster can
 *   target Undead, even those with Immunity to it.
 */
export default class AntleredHeadbandOfChernobog extends DDBEnricherData {

  static FEAR = "Charging Fear";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      wornMeleeAttack("Antler Charge", {
        ability: "str",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "piercing", bonus: "@mod" })],
        condition: "The antlers have the Push mastery property, which you can use with them even without Weapon Mastery; with Weapon Mastery, Push moves the creature 15 feet",
      }),
      itemProperty(AntleredHeadbandOfChernobog.FEAR, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "15" },
        condition: "You moved at least 15 feet in a straight line before dealing damage to the creature with the antlers",
        range: { value: null, units: "spec", special: "The creature you damaged" },
        data: {
          visibility: { requireMagic: true },
          duration: activityDuration({ units: "minute", value: "1" }),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Antlered Headband: Devil's Sight",
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("120", 20, "system.attributes.senses.ranges.darkvision")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You see normally in Dim Light and Darkness, both magical and nonmagical, within 120 feet of yourself.",
        },
      },
      {
        name: "Charging Fear: Frightened",
        activityMatch: AntleredHeadbandOfChernobog.FEAR,
        statuses: ["Frightened"],
        options: { transfer: false, durationSeconds: 60, description: "Frightened for 1 minute. It repeats the Charisma save at the end of each of its turns, ending the effect on a success." },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Dominate Monster": {
        activation: { type: "action", value: 1, condition: "You can target Undead with this casting, even those that ordinarily have Immunity to it" },
      },
    });
  }

}
