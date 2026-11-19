import _UsesOptin from "./_UsesOptin";

/** Northlands Blessing of Sif: Gift of Dexterity adds your Proficiency Bonus to a Dexterity check (again if it already has it), spending a use. */
export default class BlessingOfSif extends _UsesOptin {

  get optinName(): string {
    return "Gift of Dexterity";
  }

  get optinDescription(): string {
    return "Add your Proficiency Bonus to a Dexterity check";
  }

  get optinFlags(): { flag: string; keywords: string }[] {
    return [{ flag: "check.bonus", keywords: "bonus=@prof; ability.dex" }];
  }

}
