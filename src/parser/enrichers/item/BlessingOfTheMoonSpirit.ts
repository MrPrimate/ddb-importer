import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";

/**
 * Blessing of the Moon Spirit (Obojima: Tales from the Tall Grass): its effects are permanent.
 * Drinking raises your Hit Point maximum by 2d10, and once per Long Rest, while moonlight touches
 * you, a Bonus Action spends three Hit Dice. Drinking is a self-enchantment (see _ActiveConsumable)
 * whose riders are the roll for the increase and Moonlight Renewal, and whose rider effect carries
 * the maximum Hit Point bonus, starting at 0 to set to the roll (the parse healed 2d10 instead).
 */
export default class BlessingOfTheMoonSpirit extends DDBEnricherData {

  static INCREASE = "Hit Point Increase";

  static RENEWAL = "Moonlight Renewal";

  static EFFECT_ID = utils.namedIDStub("Blessing of the Moon Spirit", { prefix: "eff" });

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
      itemActivity(BlessingOfTheMoonSpirit.INCREASE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "When you first drink the potion: set the Blessing of the Moon Spirit effect's maximum Hit Point bonus to the roll",
        data: {
          roll: { formula: "2d10", name: BlessingOfTheMoonSpirit.INCREASE, prompt: false, visible: true },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      itemActivity(BlessingOfTheMoonSpirit.RENEWAL, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "bonus",
        activationCondition: "While moonlight touches you: expend three Hit Dice, regaining their rolls plus your Constitution modifier for each",
        noConsumeTargets: false,
        addActivityConsume: true,
        additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: "3", scaling: { mode: "", formula: "" } }],
        data: {
          uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
          healing: DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd + (3 * @abilities.con.mod)", types: ["healing"] }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Blessing of the Moon Spirit",
      endName: "End Blessing",
      effectId: BlessingOfTheMoonSpirit.EFFECT_ID,
      description: "Permanent. Your Hit Point maximum increases by the 2d10 rolled when you drank the potion: set this effect's maximum Hit Point bonus to that roll. Once per Long Rest, while moonlight touches you, you can expend three Hit Dice as a Bonus Action. This doesn't count against the number of potions affecting you.",
      activityRiders: [itemActivityId(BlessingOfTheMoonSpirit.INCREASE), itemActivityId(BlessingOfTheMoonSpirit.RENEWAL)],
      riderEffect: {
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("0", 20, "system.attributes.hp.bonuses.overall")],
      },
    });
  }

}
