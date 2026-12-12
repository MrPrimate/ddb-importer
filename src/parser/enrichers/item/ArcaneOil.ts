import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemText } from "./_ItemActivities";
import { enchantRestrictions, rangePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Arcane Oil (Lairs of Etharis, Grim Hollow Campaign Guide): coats a nonmagical weapon or up to 20
 * pieces of ammunition for 1 minute, a +2 bonus to attack and damage rolls (an action in the 2014
 * book, a Bonus Action in the 2024 one). One enchantment restriction cannot take both a weapon and
 * ammunition, so each has its own activity. The enchantment also marks the item magical: dnd5e
 * applies no magical bonus to an item without the property. What a magical item gains against the
 * hraptnon is left to the description.
 */
const DURATION: I5eActivityDuration = { value: "1", units: "minute", special: "", override: true };

export default class ArcaneOil extends DDBEnricherData {

  static WEAPON = "Coat Weapon";

  static AMMUNITION = "Coat Ammunition";

  get activationType(): TActivationCost {
    return (/\bbonus action\b/i).test(itemText(this)) ? "bonus" : "action";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ArcaneOil.WEAPON,
      activationType: this.activationType,
      data: {
        duration: { ...DURATION },
        restrictions: weaponRestrictions(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(ArcaneOil.AMMUNITION, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        activationType: this.activationType,
        activationCondition: "Up to 20 pieces of ammunition: split a larger stack first",
        data: {
          duration: { ...DURATION },
          restrictions: enchantRestrictions({ type: "consumable", categories: ["ammo"] }),
        },
      }, {
        rangeOverride: rangePatch({ units: "touch" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      type: "enchant",
      activitiesMatch: [ArcaneOil.WEAPON, ArcaneOil.AMMUNITION],
      magicalBonus: {
        bonus: "2",
      },
    }];
  }

}
