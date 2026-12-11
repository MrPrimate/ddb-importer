import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, offMidiHitPath, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Staff of the Four Seasons (The Griffon's Saddlebag: Book One, attunement by a Druid): a +2 quarterstaff
 * (DDB's bonus) with 10 charges, 1d6 + 2 back at dawn. While it has a charge, its melee attacks deal an
 * extra 1d8 damage typed by its season: one disabled damage enchantment per season (spring Radiant, summer
 * Fire, autumn Necrotic, winter Cold) to enable for the current one, gated on a charge remaining. Its 12
 * casts are DDB's; which three a season allows stays with the table in the description. Expending the
 * last charge calls for a d20, a 1 making it a nonmagical quarterstaff (Last Charge).
 */
export default class StaffOfTheFourSeasons extends DDBEnricherData {

  static SEASONS: [string, string][] = [
    ["Spring", "radiant"],
    ["Summer", "fire"],
    ["Autumn", "necrotic"],
    ["Winter", "cold"],
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      offMidiHitPath(itemFeature("Last Charge", {
        condition: "You expend the staff's last charge: on a 1, it loses all foliage and vitality and becomes a nonmagical quarterstaff",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return StaffOfTheFourSeasons.SEASONS.map(([season, type]) => weaponDamageEnchantment(
      `Staff of the Four Seasons: ${season}`,
      [weaponDamageBonus(this, `1d8[${type}]`, [helper.MELEE_ATTACK_FILTER, { k: "item.uses.value", o: "gte", v: 1 }])],
      {
        disabled: true,
        description: `In its ${season.toLowerCase()} form, while the staff has at least 1 charge, your melee attacks with it deal an extra 1d8 ${type} damage on a hit. Enable only the current season's effect. Focusing on the staff for 10 minutes changes its form for 8 hours.`,
      },
    ));
  }

}
