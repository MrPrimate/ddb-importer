import _UsesOptin from "./_UsesOptin";

/**
 * Northlands Blessing of Thor: Gift of Strength adds your Proficiency Bonus to a Strength check
 * (again if it already has it), spending a use. DDB's uses reset on a Short Rest; the feat
 * restores them on a Long Rest.
 */
export default class BlessingOfThor extends _UsesOptin {

  get optinName(): string {
    return "Gift of Strength";
  }

  get optinDescription(): string {
    return "Add your Proficiency Bonus to a Strength check";
  }

  get optinFlags(): { flag: string; keywords: string }[] {
    return [{ flag: "check.bonus", keywords: "bonus=@prof; ability.str" }];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({ type: "feat", name: "Blessing of Thor", max: "@prof", period: "lr" }),
    };
  }

}
