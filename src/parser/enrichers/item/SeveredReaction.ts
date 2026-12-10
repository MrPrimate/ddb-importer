import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Severed Reaction (Obojima: Tales from the Tall Grass): permanently, you can take two Reactions each
 * round, losing hit points equal to half your level each time you take the second; it doesn't count
 * against the potions affecting you. Drinking is a permanent self-enchantment (see _ActiveConsumable)
 * whose rider Second Reaction rolls the hit point loss on you, untyped as it is lost, not damage.
 */
export default class SeveredReaction extends DDBEnricherData {

  static REACTION = "Second Reaction";

  static EFFECT_ID = utils.namedIDStub("Severed Reaction", { prefix: "eff" });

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
      activationType: "bonus",
      duration: { value: "", units: "perm" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      // a roll, not damage: applying damage would take it from temporary hit points first
      itemActivity(SeveredReaction.REACTION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "When you take a second Reaction this round: subtract the result from your current hit points (not temporary hit points)",
        data: {
          roll: { formula: "floor(@details.level / 2)", name: "Hit Points Lost", prompt: false, visible: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Severed Reaction",
      endName: "End Severed Reaction",
      effectId: SeveredReaction.EFFECT_ID,
      description: "A headache you can never quite alleviate. You can take two Reactions each round instead of one; each time you take a second Reaction, you lose hit points equal to half your level. Permanent, and it doesn't count against the number of potions affecting you.",
      activityRiders: [itemActivityId(SeveredReaction.REACTION)],
    });
  }

}
