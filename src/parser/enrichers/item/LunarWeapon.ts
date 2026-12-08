import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { hasItemSource } from "./_ItemActivities";

/**
 * Lunar Weapon (Obojima: Tales from the Tall Grass), one record per weapon: at night its attacks deal
 * an extra 1d8 Radiant damage on a hit. DDB's restricted modifier gives a "Restriction: At night"
 * attack rolling only the 1d8; it keeps the weapon's own damage here and is named At Night, so a night
 * attack is one roll. The family root (an ammunition record standing in for any weapon) keeps its
 * parse, as does any other book's "Lunar" weapon the name hints reach.
 */
export default class LunarWeapon extends DDBEnricherData {

  static NIGHT = "At Night";

  static NIGHT_RESTRICTION = /^Restriction:\s*At night/i;

  /**
   * Whether the enricher's document is one of Obojima's moonlight weapons.
   * @param {DDBEnricherData} enricher the enricher for the item
   * @returns {boolean} true for a source 160 weapon record
   */
  static isLunarWeapon(enricher: DDBEnricherData): boolean {
    return (enricher.ddbParser as DDBItem | undefined)?.parsingType === "weapon" && hasItemSource(enricher, 160);
  }

  /**
   * The default attack's data: restricted damage attacks keep the weapon's base damage.
   * @param {DDBEnricherData} enricher the enricher for the item
   * @returns {IDDBActivityData | null} the activity hint, or null when not a moonlight weapon
   */
  static nightActivity(enricher: DDBEnricherData): IDDBActivityData | null {
    if (!LunarWeapon.isLunarWeapon(enricher)) return null;
    return {
      additionalDamageIncludeBase: true,
    };
  }

  /**
   * Renames the night restriction attack to At Night and moves the restriction into its condition.
   * @param {DDBEnricherData} enricher the enricher for the item
   * @returns {IDDBOverrideData | null} the override, or null when not a moonlight weapon
   */
  static nightOverride(enricher: DDBEnricherData): IDDBOverrideData | null {
    if (!LunarWeapon.isLunarWeapon(enricher)) return null;
    return {
      func: ({ enricher }) => {
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "attack" || !LunarWeapon.NIGHT_RESTRICTION.test(activity.name ?? "")) continue;
          activity.name = LunarWeapon.NIGHT;
          activity.activation = { ...activity.activation, condition: "At night" } as I5eActivity["activation"];
        }
      },
    };
  }

  override get activity(): IDDBActivityData | null {
    return LunarWeapon.nightActivity(this);
  }

  override get override(): IDDBOverrideData | null {
    return LunarWeapon.nightOverride(this);
  }

}
