import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Philter of Righteous Anger (Book of Ebon Tides): on a failed DC 13 Wisdom save the drinker rages for
 * 1 minute, repeating the save at the end of each turn: Advantage on melee attack rolls and an extra 1d6
 * on melee weapon attacks, attacking the nearest creature. DDB's effect put the 1d6 on attack rolls and
 * its parse added an untyped 1d6 to the save, so the rage effect is rebuilt and the damage removed.
 */
export default class PhilterOfRighteousAnger extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({ onSave: "none", parts: [] }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Philter of Righteous Anger: Fit of Rage",
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Advantage on melee attack rolls, and melee weapon attacks deal an extra 1d6 damage. You can't tell friend from foe and must attack the nearest creature (or Dash toward the nearest living one). Repeat the save at the end of each of your turns, ending the rage on a success.",
        },
        changes: [
          helper.advantageAttackChange("mwak"),
          helper.advantageAttackChange("msak"),
          helper.unsignedAddChange("1d6", 20, "system.rolls.damage.mwak.bonus"),
        ],
      },
    ];
  }

}
