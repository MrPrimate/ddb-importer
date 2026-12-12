import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Bottled Torch (Obojima: Tales from the Tall Grass): uncorked, it spews a blade of flame for 1
 * minute, with which you make melee weapon attacks as if it were an improvised weapon, dealing 2d4
 * Fire damage on a hit. Uncorking is a self-enchantment (see _ActiveConsumable) whose rider is the
 * Fiery Blade attack, in place of the parse's damage roll. dnd5e gives a consumable's attack your
 * Proficiency Bonus only with the Tavern Brawler feat, as for an improvised weapon.
 */
export default class BottledTorch extends DDBEnricherData {

  static BLADE = "Fiery Blade";

  static EFFECT_ID = utils.namedIDStub("Bottled Torch", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      name: "Uncork",
      activationType: "bonus",
      duration: { value: "1", units: "minute" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(BottledTorch.BLADE, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        activationType: "action",
        activationCondition: "While the blade burns (1 minute; it goes out early if submerged in water)",
        targetType: "creature",
        targetCount: "1",
        data: {
          attack: attackPatch({ ability: "str", type: "melee", classification: "weapon" }),
          damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["fire"] })] }),
          range: feetRange("5"),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Bottled Torch",
      drinkName: "Uncork",
      endName: "Put Out the Blade",
      effectId: BottledTorch.EFFECT_ID,
      description: "A blade of flame for 1 minute: melee weapon attacks with it as an improvised weapon deal 2d4 Fire damage. It goes out early if submerged in water.",
      activityRiders: [itemActivityId(BottledTorch.BLADE)],
    });
  }

}
