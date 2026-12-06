import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck } from "./_ItemActivities";

/**
 * Redsmith Crucible Set (The Griffon's Saddlebag: Book Two): magic smith's tools. If you are proficient
 * with smith's tools or a dwarf, an action and the command word start reforging a nonmagical metal
 * weapon held in the crucible for 10 minutes, then a DC 10 Strength check with the tools: on a success
 * the weapon counts as magical for 24 hours and can become another weapon type with the same
 * properties (Reforge Weapon, once a day). DDB's utility is replaced.
 */
export default class RedsmithCrucibleSet extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const reforge = itemCheck("Reforge Weapon", {
      ability: "str",
      dc: "10",
      activationType: "minute",
      activationValue: 10,
      condition: "Proficient with smith's tools or a dwarf: speak the command word and hold a nonmagical metal weapon in the crucible for 10 minutes, then make the check using the smith's tools. On a success the weapon counts as magical for 24 hours, and can become another type of weapon that shares the same properties, until it reverts",
      period: "day",
      self: true,
    });
    foundry.utils.setProperty(reforge, "build.checkOverride.associated", ["smith"]);
    return [reforge];
  }

}
