import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, itemUses, weaponRange } from "./_ItemActivities";
import { instantDuration, targetPatch, touchRange } from "../data/ActivityShapes";

/**
 * Weapon of Verdict (The Griffon's Saddlebag: Book Two), every weapon record: 3 charges, regaining
 * 1d3 at dawn. Condemn: on a hit, a charge deals an extra 1d8 fire (DDB's "Restriction:" attack,
 * rebuilt to spend it). Commend: an action and a charge heal a creature other than you that you
 * touch with the weapon for 1d8 + 2.
 */
export default class WeaponOfVerdict extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Condemn", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["fire"] })],
        condition: "When you hit a creature with this weapon",
        range: weaponRange(this),
        charges: "1",
        noeffect: true,
      }),
      itemActivity("Commend", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "2", types: ["healing"] }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: { type: "action", value: 1, condition: "Touch a creature other than yourself with the weapon" },
        rangeOverride: touchRange(),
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

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
