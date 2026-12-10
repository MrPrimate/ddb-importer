import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Essence of Rage (The Griffon's Saddlebag: Book One): drinking it starts a level 1 Barbarian's rage
 * for 1 minute (Resistance to Bludgeoning, Piercing and Slashing damage, a +2 bonus to Strength melee
 * damage, Advantage on Strength checks and saves), even in Heavy armor. Ending a turn without
 * attacking, forcing a save or extending the rage costs 1d4 Psychic damage, and the rage continues
 * (Rage Strain). It ends early when you are Incapacitated.
 */
export default class EssenceOfRage extends DDBEnricherData {

  static RAGE = "Drink";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: EssenceOfRage.RAGE,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: activityDuration({ units: "minute", value: "1", special: "Or until you have the Incapacitated condition" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Rage Strain", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You end your turn in the rage without having attacked an enemy, forced an enemy to make a save or extended the rage with a Bonus Action: the rage lasts another round",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "psychic" })],
        selfTarget: true,
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Essence of Rage: Rage",
      activityMatch: EssenceOfRage.RAGE,
      changes: [
        helper.unsignedAddChange("2", 20, "system.rolls.damage.mwak.bonus"),
        helper.damageResistanceChange("bludgeoning"),
        helper.damageResistanceChange("piercing"),
        helper.damageResistanceChange("slashing"),
        helper.advantageAbilitySaveChange("str"),
        helper.advantageAbilityCheckChange("str"),
      ],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "A level 1 Barbarian's Rage, even in Heavy armor: the +2 damage applies to Strength attacks only. You can't cast spells or concentrate while it lasts.",
      },
    }];
  }

}
