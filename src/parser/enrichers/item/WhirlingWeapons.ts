import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Whirling Weapons (The Griffon's Saddlebag: Book Two), every weapon record (the name hint) and the
 * "Varies" root: light, finesse weapons (DDB's properties). After the Attack action with one held in
 * one hand, a bonus action makes another attack with it whose damage adds no ability modifier
 * unless it is negative (Bonus Attack: the weapon's own damage dice, filled in at cleanup, as dnd5e
 * adds the modifier to a weapon's base damage). With one in each hand, the bonus action attacks with
 * each; the Two-Weapon Fighting style adds the modifier back. The root keeps its description-only
 * utility.
 */
export default class WhirlingWeapons extends WeaponProperties {

  static BONUS = "Bonus Attack";

  get isWeapon(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon";
  }

  // the "Varies" root's primary is a description-only utility with nothing to replace it
  override get stopDefaultActivity(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [
      itemActivity(WhirlingWeapons.BONUS, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        data: {
          attack: { ability: "", bonus: "", flat: false, type: { value: "", classification: "weapon" } },
          duration: instantDuration(),
        },
      }, {
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "When you take the Attack action and attack with this weapon held in one hand: another attack with it. With a different whirling weapon in each hand, attack once with each. With the Two-Weapon Fighting fighting style, add your ability modifier to the damage as a situational bonus when it is positive (a negative one is already included)",
        },
        // the weapon's own reach or thrown range
        generateRange: false,
        targetOverride: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          template: {},
          override: true,
        }) as IDDBActivityBuild["targetOverride"],
      }),
    ];
  }

  /** The bonus attack takes the weapon's one-handed damage dice, with the modifier only when negative. */
  override async cleanup(): Promise<void> {
    const system = this.data.system as { damage?: { base?: I5eDamagePart }; activities?: Record<string, I5eActivity> };
    const base = system.damage?.base;
    const bonus = Object.values(system.activities ?? {}).find((activity) => activity.name === WhirlingWeapons.BONUS) as I5eAttackActivity | undefined;
    if (!base || !bonus) return;
    bonus.damage = {
      ...bonus.damage,
      includeBase: false,
      parts: [{ ...foundry.utils.deepClone(base), bonus: "min(@mod, 0)" }],
    };
  }

}
