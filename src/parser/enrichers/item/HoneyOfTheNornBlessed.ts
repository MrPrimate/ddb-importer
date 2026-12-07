import DDBEnricherData from "../data/DDBEnricherData";
import NorthlandsHoney from "./_NorthlandsHoney";

/** Honey of the Norn-Blessed (Northlands Worldbook): Advantage on Dexterity saves for 1 hour, and once in that hour Augury. */
export default class HoneyOfTheNornBlessed extends NorthlandsHoney {

  get effectId(): string {
    return "ddbHoneyNornBlss";
  }

  get benefit(): string {
    return "Advantage on Dexterity saving throws.";
  }

  get benefitChanges(): IActiveEffectChangeData[] {
    return [DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("dex")];
  }

  get spell(): string {
    return "Augury";
  }

}
