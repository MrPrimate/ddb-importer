import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";

/**
 * Lycan weapons (Lairs of Etharis, Grim Hollow Campaign Guide), every "Lycan <weapon>" record: DDB's
 * +2 stays. A hit on a lycanthrope forces it back into its humanoid form unless it succeeds on a
 * DC 10 Charisma save, a triggered save in place of the parse's action one. The vampire regeneration
 * clause is left to the description. DDB types the family root as ammunition, so it gets nothing.
 */
export default class LycanWeapon extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemProperty("Force Humanoid Form", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "10" },
        condition: "You hit a lycanthrope: on a failed save it is forced back into its humanoid form",
        range: weaponRange(this),
        noeffect: true,
      }),
    ];
  }

}
