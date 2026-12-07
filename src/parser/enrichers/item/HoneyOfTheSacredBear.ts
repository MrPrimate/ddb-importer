import DDBEnricherData from "../data/DDBEnricherData";
import NorthlandsHoney from "./_NorthlandsHoney";

/**
 * Honey of the Sacred Bear (Northlands Worldbook): Advantage on Strength checks for 1 hour, and once
 * in that hour Heroism on yourself, without Concentration.
 */
export default class HoneyOfTheSacredBear extends NorthlandsHoney {

  get effectId(): string {
    return "ddbHoneySacrdBer";
  }

  get benefit(): string {
    return "Advantage on Strength checks.";
  }

  get benefitChanges(): IActiveEffectChangeData[] {
    return [DDBEnricherData.ChangeHelper.advantageAbilityCheckChange("str")];
  }

  get spell(): string {
    return "Heroism";
  }

  override get castDetails(): NorthlandsHoney["castDetails"] {
    return {
      ignoreProperties: ["concentration"],
      range: { value: "", units: "self" },
      target: { affects: { count: "", type: "self", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
    };
  }

}
