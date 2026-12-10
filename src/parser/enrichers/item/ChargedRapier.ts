import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { selfRange } from "../data/ActivityShapes";

/**
 * Charged Rapier (The Griffon's Saddlebag: Book Two), +1 with DDB's extra 1d4 lightning on every
 * hit: resistance to lightning damage while holding it (which DDB leaves out). Electric Charge: if
 * proficient, after moving at least 20 feet in a straight line on your turn, a bonus action turns
 * you into a bolt of lightning to an unoccupied space up to 20 feet further along the line; roll
 * d20 + 9 against the AC of each creature in the 5-foot-wide line, 1d4 + 1 lightning on a hit.
 */
export default class ChargedRapier extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Electric Charge", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noeffect: true,
        data: {
          // the item's own d20 + 9, not the wielder's attack bonus
          attack: { ability: "", bonus: "9", flat: true, type: { value: "melee", classification: "weapon" } },
          damage: {
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "1", types: ["lightning"] })],
          },
          range: selfRange(),
          target: {
            override: true,
            affects: { count: "", type: "creature", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "line", size: "20", width: "5", height: "", units: "ft" },
          },
          visibility: { requireMagic: true },
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateRange: false,
        generateTarget: false,
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "If you are proficient with the rapier, after moving at least 20 feet in a straight line on your turn: become a bolt of lightning and reappear in an unoccupied space you can see up to 20 feet further along the line. One roll against each creature in the line",
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Charged Rapier: Grounded",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("lightning")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "While holding the rapier, you have resistance to lightning damage." },
      },
    ];
  }

}
