import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Tome of Advanced Fighting Styles (The Griffon's Saddlebag: Book Two): 48 hours of study over 6
 * days or fewer grant one Advanced Fighting Style you don't already have (Study the Tome, offering
 * one permanent effect per style). The book then loses its magic for a century (one use, restored
 * by hand). Advanced Simplicity's 19-20 critical range on simple weapons is an AC5e critical
 * threshold and Crushing Blows' critical damage on heavy melee weapons an AC5e damage bonus; the
 * other styles are described on their effects.
 */
export default class TomeOfAdvancedFightingStyles extends DDBEnricherData {

  static STUDY = "Study the Tome";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: TomeOfAdvancedFightingStyles.STUDY,
      activationType: "special",
      activationCondition: "48 hours over a period of 6 days or fewer studying the book and practicing its guidelines: choose one Advanced Fighting Style you don't already have",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      data: {
        duration: permanentDuration(),
        // one style: midi would apply every linked effect without the choice
        midiProperties: { chooseEffects: true },
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const style = (name: string, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name: `Advanced Fighting Style: ${name}`,
      activityMatch: TomeOfAdvancedFightingStyles.STUDY,
      options: { transfer: false, durationSeconds: null, expiry: null, description },
      ...extra,
    });
    return [
      style("Advanced Simplicity", "Your attacks made with simple weapons score a critical hit on a roll of 19 or 20.", {
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "set=min(baseValue, 19); ['simpleM', 'simpleR'].includes(item.type?.value)",
            20,
            "flags.automated-conditions-5e.attack.criticalThreshold",
          ),
        ],
      }),
      style("Crushing Blows", "When you score a critical hit using a melee weapon that has the Heavy property, the target takes extra bludgeoning damage equal to 5 + the ability modifier you used for the attack and damage rolls.", {
        // dnd5e builds its rule bonuses before the damage roll is marked critical, so only AC5e can
        // gate the bonus on the critical; @mod is the rolled weapon's attack ability modifier
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=(5 + @mod)[bludgeoning]; isCritical && actionType.mwak && itemProperties.hvy",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      }),
      style("Net Mastery", "When you throw a net, its normal and long range are doubled. The first time a creature tries to escape a net you threw, the escape DC is 8 + your proficiency bonus + your Strength or Dexterity modifier (your choice), unless it's already higher."),
      style("Quick Shot", "You have a firing reach of 5 feet + your normal reach. While wielding a ranged weapon, creatures provoke an opportunity attack from you when they move out of your firing reach."),
      style("Readied Bulwark", "You have a +2 bonus to AC against opportunity attacks while holding a shield."),
      style("Versatile Expert", "When you hit with a weapon that has the Versatile property, you can use its two-handed damage die even when wielding it in one hand."),
    ];
  }

  override get override(): IDDBOverrideData {
    // the book regains its magic only after a century
    return itemUses(this, "1");
  }

}
