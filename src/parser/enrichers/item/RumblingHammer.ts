import WeaponProperties from "./_WeaponProperties";
import { removeItemSpellCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";

/**
 * Rumbling Hammer (Northlands Worldbook), the "Rumbling Maul" and "Rumbling Warhammer" records and
 * the "Rumbling Hammer" root (typed as ammunition, so it gets nothing, its DDB cast included):
 * immediately after you score a Critical Hit with the hammer, it casts Thunderclap, using your level
 * for the cantrip's damage. DDB's cast, at will and triggered by that hit; your allies' Immunity to
 * its damage is by hand.
 */
export default class RumblingHammer extends WeaponProperties {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override async cleanup(): Promise<void> {
    if (!this.isWeapon) {
      removeItemSpellCasts(this);
      return;
    }
    setItemCastUses(this.data, { unlimited: ["Thunderclap"] });
    setItemCastDetails(this.data, {
      Thunderclap: {
        activation: {
          type: "special",
          value: null,
          condition: "Immediately after you score a Critical Hit with the hammer. Your allies have Immunity to this casting's damage",
        },
      },
    });
  }

}
