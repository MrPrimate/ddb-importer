import DDBEnricherData from "../data/DDBEnricherData";
import BeastCollar from "./_BeastCollar";

/** Studded Collar +1, +2 and +3 (The Pugilist Class, by NAME_HINTS): the Beast's AC and saving throws. */
export default class StuddedCollar extends BeastCollar {

  get collarName(): string {
    return "Studded Collar";
  }

  get benefit(): string {
    return "Armor Class and saving throws";
  }

  collarChanges(bonus: string): IActiveEffectChangeData[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      helper.unsignedAddChange(bonus, 20, "system.attributes.ac.bonus"),
      helper.unsignedAddChange(bonus, 20, "system.rolls.ability.save.bonus"),
    ];
  }

}
