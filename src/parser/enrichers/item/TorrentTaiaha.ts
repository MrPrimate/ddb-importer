import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { ACTOR_PROF_ATTACK_BONUS, castFallbacks, dropCastFallbacks, itemActivity, noExtraAttackDamage, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";

/**
 * Torrent Taiaha (The Griffon's Saddlebag: Book One): a +1 Quarterstaff whose water can lash out in a
 * proficient melee attack (your Proficiency Bonus whatever your Quarterstaff training) with a 10-foot
 * reach dealing 1d4 Bludgeoning, also +1 (Water Lash, with a Wisdom copy for the Wisdom modifier it can
 * use instead of Strength; DDB put the 1d4 on the staff's own attack). While holding it you walk on
 * liquids, and once per dawn cast control water, flood or part water only, ending early if you let go of
 * the staff (DDB's cast on the item's use).
 */
export default class TorrentTaiaha extends WeaponProperties {

  static CONDITION = "Flood or part water only. The spell ends early if you are no longer holding the staff";

  static lash(name: string, ability: string, condition: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      noeffect: true,
      data: {
        attack: { ability, bonus: ACTOR_PROF_ATTACK_BONUS, type: { value: "melee", classification: "weapon" } },
        damage: {
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["bludgeoning"], bonus: "@mod + 1" })],
        },
      } as Partial<I5eActivity>,
    }, {
      generateAttack: true,
      generateDamage: true,
      activationOverride: { type: "action", value: 1, condition },
      rangeOverride: { override: true, value: "10", units: "ft", special: "" },
      targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
    });
  }

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      TorrentTaiaha.lash("Water Lash", "str", "Lash out with the staff's water; the water shrinks back to the staff after the attack"),
      TorrentTaiaha.lash("Water Lash (Wisdom)", "wis", "Lash out with the staff's water using your Wisdom modifier instead of Strength"),
      ...castFallbacks([{ spell: "Control Water", charges: 1, condition: TorrentTaiaha.CONDITION }]).map(offMidiHitPath),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Control Water": {
        activation: { type: "action", value: 1, condition: TorrentTaiaha.CONDITION },
      },
    });
    dropCastFallbacks(this, ["Control Water"]);
  }

}
