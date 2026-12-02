import WroughtArmor from "./_WroughtArmor";

/** Feywrought Armor (The Book of Many Things), every armor record: charmed saves; compulsion as an action. */
export default class FeywroughtArmor extends WroughtArmor {

  get condition(): string {
    return "charmed";
  }

  get spell(): string {
    return "Compulsion";
  }

  override get activation(): I5eActivityActivation | null {
    return { type: "action", value: 1, condition: "While wearing the armor" } as I5eActivityActivation;
  }

}
