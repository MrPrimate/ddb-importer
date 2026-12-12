import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity } from "./_ItemActivities";
import { activityDuration, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Gambler's Blade (Lost Laboratory of Kwalish), one record per sword: choose a +1 to +3 bonus to
 * its attack and damage rolls, taking the same penalty to your death saving throws, and change it
 * each day at dawn. A self enchantment with a profile per bonus: the profile sets the sword's
 * magical bonus and carries the death save penalty as a rider, a transferring effect dnd5e applies
 * to the wielder only while that profile is active.
 */
export default class GamblersBlade extends DDBEnricherData {

  static WAGER = "Choose the Wager";

  static BONUSES = [1, 2, 3];

  static penaltyId(bonus: number): string {
    return utils.namedIDStub(`Gambler's Blade Penalty ${bonus}`, { prefix: "ddb" });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(GamblersBlade.WAGER, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Choose the sword's bonus; you can change it each day at dawn",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: activityDuration({ units: "" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const profiles: IDDBEffectHint[] = GamblersBlade.BONUSES.map((bonus) => ({
      type: "enchant",
      name: `Gambler's Blade: +${bonus}`,
      activityMatch: GamblersBlade.WAGER,
      changes: [
        helper.overrideChange(`${bonus}`, 20, "system.magicalBonus"),
        // choosing another bonus replaces this one; choosing it again ends the wager
        helper.overrideChange("Change or End the Wager", 20, "activities[enchant].name"),
      ],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: `+${bonus} to attack and damage rolls with the sword, and -${bonus} to your death saving throws.`,
      },
      data: {
        flags: {
          ddbimporter: {
            effectIdLevel: { min: null, max: null },
            effectRiders: [GamblersBlade.penaltyId(bonus)],
          },
        },
      },
    }));
    const penalties: IDDBEffectHint[] = GamblersBlade.BONUSES.map((bonus) => ({
      name: `Gambler's Blade: -${bonus} Death Saves`,
      changes: [helper.addChange(`-${bonus}`, 20, "system.attributes.death.roll.bonus")],
      options: { transfer: true, durationSeconds: null, expiry: null, description: `-${bonus} to death saving throws while the sword carries its +${bonus}.` },
      data: { _id: GamblersBlade.penaltyId(bonus) },
    }));
    return [...profiles, ...penalties];
  }

}
