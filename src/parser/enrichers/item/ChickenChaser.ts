import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activitySave, damagePatch, instantDuration, limitedUses, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Chicken Chaser (Obojima: Tales from the Tall Grass): drinking lets you speak with chickens
 * permanently, and once ever you can crow to summon 100 chickens in a 20-foot radius around you:
 * each other creature there makes a DC 19 Dexterity save, 30d6 Slashing damage on a failure and half
 * on a success. Drinking is a self-enchantment (see _ActiveConsumable) whose rider is that save with
 * one use of its own, in place of the parse's save against a touched creature.
 */
export default class ChickenChaser extends DDBEnricherData {

  static CROW = "Chicken Stampede";

  static EFFECT_ID = utils.namedIDStub("Chicken Chaser", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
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
      itemActivity(ChickenChaser.CROW, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        activationCondition: "Crow a thunderous cackle: 100 chickens appear around you. Once you have done so, you can't do so again",
        noConsumeTargets: false,
        addActivityConsume: true,
        noTemplate: false,
        data: {
          uses: limitedUses({ max: "1" }),
          range: selfRange(),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "Each creature in the area other than you",
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "20", units: "ft" }),
            override: true,
          }),
          save: activitySave({ ability: ["dex"], dc: "19" }),
          damage: damagePatch({ onSave: "half", includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 30, denomination: 6, types: ["slashing"] })] }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Chicken Chaser",
      endName: "End Chicken Chaser",
      effectId: ChickenChaser.EFFECT_ID,
      description: "Permanent: your hair is dark red and you can speak with chickens, as if by Speak with Animals. Once, you can crow to summon 100 chickens around you. This doesn't count against the number of potions affecting you.",
      activityRiders: [itemActivityId(ChickenChaser.CROW)],
    });
  }

}
