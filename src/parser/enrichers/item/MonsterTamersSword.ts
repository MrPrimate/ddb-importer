import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemFeature, itemHeal, itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Monster Tamer's Sword (The Griffon's Saddlebag: Book Two): one record per sword, and DDB's root.
 * 6 charges, 1d4 + 2 back at dawn. Your reaction and a charge, when the sword drops a Large or smaller
 * beast or monstrosity of CR 3 or lower to 0 hit points, call for a DC 15 Charisma save (Capture):
 * on a failure it is held in the sword with 1 hit point. An action releases it within 10 feet for 1
 * minute (Release Creature, a summon with an empty profile for the creature the GM has), friendly and
 * obeying your commands; touching it with the sword as an action returns it early (Recall Creature).
 * A bonus action and 1 or more charges restore 10 hit points per charge to it (Restore Captive).
 */
export default class MonsterTamersSword extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemProperty("Capture", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "15" },
        activationType: "reaction",
        condition: "You reduce a Large or smaller beast or monstrosity of challenge rating 3 or lower to 0 hit points with the sword: on a failed save it disappears into the sword with 1 hit point; on a success it falls to 0 hit points. Shapechangers succeed automatically. One captured creature at a time",
        range: { value: null, units: "spec", special: "The creature reduced to 0 hit points" },
        charges: "1",
        noeffect: true,
        data: instant,
      }),
      itemActivity("Release Creature", DDBEnricherData.ACTIVITY_TYPES.SUMMON, {
        activationType: "action",
        activationCondition: "Speak the command phrase while holding the sword: the captured creature appears friendly to you and your companions, rolls its own initiative and obeys your verbal commands (no action required). It returns after 1 minute if you are within 100 feet of it, and stops being friendly if it can't return, if you release control of it as a bonus action, or if you or an ally damages it",
        data: {
          summon: { mode: "", prompt: true },
          profiles: [{ name: "", count: "1" }],
          match: { proficiency: false, attacks: false, saves: false, disposition: true },
          bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
          range: { value: "10", units: "ft", special: "", override: true },
          duration: activityDuration({ units: "minute", value: "1" }),
        } as Partial<I5eActivity>,
      }, { generateSummon: true }),
      itemFeature("Recall Creature", {
        activationType: "action",
        condition: "Touch the released creature with the sword: it returns to the sword",
        targetCreature: true,
        rangeSpecial: "Touch, with the sword",
      }),
      itemHeal("Restore Captive", DDBEnricherData.basicDamagePart({ customFormula: "10 * @scaling", types: ["healing"] }), {
        activationType: "bonus",
        condition: "Speak the command word while holding the sword and the captured creature is in it or within 30 feet of you: 10 hit points per charge spent. A captured creature can regain hit points only this way",
        range: { value: "30", units: "ft" },
        charges: "1",
        scalingMax: "6",
        data: instant,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d4 + 2" }]);
  }

}
