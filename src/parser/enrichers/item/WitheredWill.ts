import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activitySave, instantDuration, limitedUses, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Withered Will (Obojima: Tales from the Tall Grass): for 1 minute you can use a Bonus Action to
 * exhale a 60-foot cone; each creature in it makes a DC 17 Constitution save or, until the start of
 * your next turn, has its speed halved, can't take Reactions and has Disadvantage on attack rolls.
 * At the start of your next turn you regain the breath on a 4-6. Drinking is a self-enchantment (see
 * _ActiveConsumable) whose rider Withering Vapor is the save, with one use recharging on 4-6.
 */
export default class WitheredWill extends DDBEnricherData {

  static VAPOR = "Withering Vapor";

  static EFFECT_ID = utils.namedIDStub("Withered Will", { prefix: "eff" });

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
      duration: { value: "1", units: "minute" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(WitheredWill.VAPOR, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "bonus",
        activationCondition: "Exhale a cloud of withering vapor; it recharges on a 4-6 at the start of your next turn (roll it from the sheet unless it rolls itself)",
        addActivityConsume: true,
        noConsumeTargets: false,
        noeffect: false,
        noTemplate: false,
        data: {
          save: activitySave({ ability: ["con"], dc: "17" }),
          uses: limitedUses({ max: "1", period: "recharge", formula: "4" }),
          range: selfRange(),
          target: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "1", contiguous: false, type: "cone", size: "60", units: "ft" }),
            override: true,
          }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...activeConsumableEffects({
        name: "Withered Will",
        endName: "End Withered Will",
        effectId: WitheredWill.EFFECT_ID,
        description: "For 1 minute you can exhale a 60-foot cone of withering vapor as a Bonus Action, regaining the use at the start of your next turn on a 4-6.",
        activityRiders: [itemActivityId(WitheredWill.VAPOR)],
      }),
      {
        name: "Withered",
        activityMatch: WitheredWill.VAPOR,
        changes: [
          helper.movementMultiplierChange("0.5"),
          helper.ruleDisadvantageChange("attack"),
        ],
        midiChanges: [helper.midiNoReactionsChange()],
        ac5eChanges: [helper.ac5eNoReactionsChange()],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Speed halved, no Reactions and Disadvantage on attack rolls until the start of the exhaling creature's next turn.",
        },
      },
    ];
  }

}
