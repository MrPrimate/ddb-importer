import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Leather Golem Armor (Lost Laboratory of Kwalish): +1 AC (DDB's magical bonus) and +1 to saves
 * against spells and other magical effects, immunity to effects that alter your form, and lightning
 * resistance (DDB's modifier), with 5 temporary hit points whenever you take lightning damage.
 * Cursed: fire damage gives Disadvantage on attack rolls and ability checks until the end of your
 * next turn, and a critical hit against you calls for a d6, a 6 sending you berserk.
 *
 * The save bonus is an AC5e save bonus for spells and AC5e's magical sources (an effect with no
 * magic marker cannot be told apart). The absorption, the aversion and the berserk die are activities used when they
 * trigger.
 */
export default class LeatherGolemArmor extends DDBEnricherData {

  static AVERSION = "Curse: Aversion of Fire";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Lightning Absorption", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationCondition: "Whenever you take lightning damage",
        data: {
          healing: DDBEnricherData.basicDamagePart({ bonus: "5", types: ["temphp"], scalingMode: "none" }),
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }),
      itemActivity(LeatherGolemArmor.AVERSION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "While cursed, you take fire damage",
        noeffect: false,
        data: { duration: { value: "", units: "spec", special: "Until the end of your next turn", override: true } },
      }),
      itemActivity("Curse: Berserk", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "While cursed, a critical hit is made against you: on a 6 you go berserk and the armor can't be removed",
        data: { roll: { formula: "1d6", prompt: false, visible: true, name: "Berserk" }, duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Leather Golem Armor: Saves Against Spells",
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("bonus=1; isSpell || isMagical", 20, "flags.automated-conditions-5e.save.bonus")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 to saving throws against spells and other magical effects.",
        },
      },
      {
        name: "Aversion of Fire",
        activityMatch: LeatherGolemArmor.AVERSION,
        changes: [helper.ruleDisadvantageChange("attack"), helper.ruleDisadvantageChange("check")],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          description: "Disadvantage on attack rolls and ability checks until the end of your next turn.",
        },
      },
    ];
  }

}
