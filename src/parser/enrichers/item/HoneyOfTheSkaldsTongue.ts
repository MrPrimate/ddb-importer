import DDBEnricherData from "../data/DDBEnricherData";
import NorthlandsHoney from "./_NorthlandsHoney";

/**
 * Honey of the Skald's Tongue (Northlands Worldbook): Advantage on Performance and Persuasion checks
 * for 1 hour, and once in that hour Suggestion (DC 15).
 */
export default class HoneyOfTheSkaldsTongue extends NorthlandsHoney {

  get effectId(): string {
    return "ddbHoneySkaldTng";
  }

  get benefit(): string {
    return "Advantage on Charisma (Performance) and Charisma (Persuasion) checks.";
  }

  get benefitChanges(): IActiveEffectChangeData[] {
    return [
      DDBEnricherData.ChangeHelper.advantageSkillChange("prf"),
      DDBEnricherData.ChangeHelper.advantageSkillChange("per"),
    ];
  }

  get spell(): string {
    return "Suggestion";
  }

  override get castDetails(): NorthlandsHoney["castDetails"] {
    return { dc: 15 };
  }

}
