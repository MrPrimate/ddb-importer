import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, weaponRange } from "./_ItemActivities";
import { actionActivation, damagePatch } from "../data/ActivityShapes";

/**
 * Delerium-Forged weapons (Dungeons of Drakkenheim): +2 and a spellcasting focus (DDB's). Attacking
 * with the spellcasting ability modifier instead of Strength or Dexterity is optional, so it is a
 * Spellcasting Attack rider beside the weapon's own attack rather than an override of it. A 20 on
 * an attack roll against a humanoid forces a DC 15 Constitution save: 3d6 necrotic and a level of
 * contamination (tracked by hand) on a failure, nothing on a success.
 */
export default class DeleriumForgedWeapon extends WeaponProperties {

  // DDB gives the any-sword record a +2 to spell attacks that its weapon records do not carry
  override get clearAutoEffects(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType !== "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemActivity("Spellcasting Attack", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        // the weapon's own damage, with the spellcasting modifier as the attack ability
        data: { damage: damagePatch({ includeBase: true, parts: [] }) },
      }, {
        generateAttack: true,
        generateRange: false,
        generateTarget: false,
        attackData: { ability: "spellcasting" },
        activationOverride: actionActivation("Use your spellcasting ability modifier for the attack and damage rolls"),
      }),
      itemProperty("Contaminating Critical", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["necrotic"] })],
        onSave: "none",
        condition: "When you roll a 20 on an attack roll with this weapon against a humanoid; a failed save also gives one level of contamination",
        range: weaponRange(this),
        noeffect: true,
      }),
    ];
  }

}
