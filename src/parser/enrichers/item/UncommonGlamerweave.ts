import DDBEnricherData from "../data/DDBEnricherData";
import Glamerweave from "./Glamerweave";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Uncommon Glamerweave: the pattern can rise from the cloth, and once per dawn a d4 is added to a
 * Charisma (Performance) or (Persuasion) check. DDB's modifiers made that a permanent +1d4 on both
 * skills; it is a roll spending the dawn use instead, and with AC5e an opt-in on those checks that
 * adds the d4 and spends the same use.
 */
export default class UncommonGlamerweave extends Glamerweave {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Glamer Flourish", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "When you make a Charisma (Performance) or Charisma (Persuasion) check: add the roll",
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: { roll: activityRoll({ formula: "1d4", name: "Glamer Flourish" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Glamer Flourish";
    return [{
      name,
      ac5eOnly: true,
      options: { transfer: true, durationSeconds: null, expiry: null, description: "Once per dawn, add a d4 to a Charisma (Performance) or Charisma (Persuasion) check." },
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange(
          `bonus=1d4; usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}; optin; (skill.prf || skill.per) && ability.cha; name=${name}`,
          20,
          "flags.automated-conditions-5e.skill.bonus",
        ),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
