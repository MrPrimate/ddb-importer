import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Demonglass weapons (Frontiers of Eberron: Quickstone), every weapon record and DDB's "Demonglass
 * Weapon" root: DDB's +1 stands. On a Critical Hit the target is Frightened of you until the end of
 * its next turn (Terrify), and you have Advantage on saving throws until the end of your next turn
 * (Fiendish Vigour, on yourself), both used after the critical.
 */
export default class DemonglassWeapon extends WeaponProperties {

  static TERRIFY = "Terrify";

  static VIGOUR = "Fiendish Vigour";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DemonglassWeapon.TERRIFY, {
        condition: "You score a Critical Hit with this weapon: the target is Frightened of you",
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: specialDuration("Until the end of its next turn"),
        effects: true,
      }),
      itemFeature(DemonglassWeapon.VIGOUR, {
        condition: "You score a Critical Hit with this weapon",
        duration: specialDuration("Until the end of your next turn"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Demonglass: Frightened",
        activityMatch: DemonglassWeapon.TERRIFY,
        statuses: ["Frightened"],
        options: { transfer: false, durationSeconds: null, expiry: "targetEnd", description: "Frightened of the wielder until the end of its next turn." },
      },
      {
        name: DemonglassWeapon.VIGOUR,
        activityMatch: DemonglassWeapon.VIGOUR,
        options: { transfer: false, durationSeconds: null, expiry: "sourceEnd", description: "Advantage on saving throws until the end of your next turn." },
        // per ability: dnd5e drops a mode on rolls.ability.save for actors without stored roll data
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
      },
    ];
  }

}
