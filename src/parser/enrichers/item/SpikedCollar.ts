import DDBEnricherData from "../data/DDBEnricherData";
import BeastCollar from "./_BeastCollar";

/** Spiked Collar +1, +2 and +3 (The Pugilist Class, by NAME_HINTS): the Beast's attack and damage rolls. */
export default class SpikedCollar extends BeastCollar {

  get collarName(): string {
    return "Spiked Collar";
  }

  get benefit(): string {
    return "its attack rolls and damage rolls";
  }

  collarChanges(bonus: string): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    return ["mwak", "rwak"].flatMap((attack) => [
      helper.unsignedAddChange(bonus, 20, `system.rolls.attack.${attack}.bonus`),
      helper.unsignedAddChange(bonus, 20, `system.rolls.damage.${attack}.bonus`),
    ]);
  }

}
