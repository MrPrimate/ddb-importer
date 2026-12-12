import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activitySave, damagePatch, instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Lightning Breath (Obojima: Tales from the Tall Grass): for 24 hours you can exhale an arc of
 * lightning once, as a Bonus Action, at a creature within 30 feet: a DC 12 Dexterity save, 1d10
 * Lightning damage on a failure and half on a success, which ends the potion. Drinking is a
 * self-enchantment (see _ActiveConsumable) whose rider is the breath, with one use per drink (the
 * parse rolled the save when drinking). Enhanced Lightning Breath is DC 16 and 3d10.
 */
export default class LightningBreath extends DDBEnricherData {

  static BREATH = "Exhale Lightning";

  static POTION = { name: "Lightning Breath", dc: "12", number: 1 };

  get potion(): { name: string; dc: string; number: number } {
    return (this.constructor as typeof LightningBreath).POTION;
  }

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
      duration: { value: "24", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(LightningBreath.BREATH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "bonus",
        activationCondition: "While the potion is active; exhaling ends it (use End Lightning Breath)",
        noConsumeTargets: false,
        addActivityConsume: true,
        rangeType: "ft",
        rangeValue: 30,
        overrideRange: true,
        targetType: "creature",
        targetCount: "1",
        data: {
          uses: limitedUses({ max: "1" }),
          save: activitySave({ ability: ["dex"], dc: this.potion.dc }),
          damage: damagePatch({
            onSave: "half",
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ number: this.potion.number, denomination: 10, types: ["lightning"] })],
          }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: this.potion.name,
      endName: "End Lightning Breath",
      effectId: utils.namedIDStub(this.potion.name, { prefix: "eff" }),
      description: `For 24 hours your breath sparks: once, as a Bonus Action, exhale lightning at a creature you can see within 30 feet (DC ${this.potion.dc} Dexterity save, ${this.potion.number}d10 Lightning damage, half on a success), which ends the potion.`,
      activityRiders: [itemActivityId(LightningBreath.BREATH)],
    });
  }

}
