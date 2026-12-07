import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/** "Advantage on Intelligence, Wisdom, and Charisma saving throws against magic." */
export default class GnomeCunning extends _SaveAdvantageVsCondition {

  override get saveAdvantageExtraConditions(): string[] {
    return ["isSpell || isMagical"];
  }

  override get saveAdvantageAbilities(): string[] {
    return ["int", "wis", "cha"];
  }

  override get saveAdvantageLabel(): string {
    return "magic (Intelligence, Wisdom and Charisma saves)";
  }

}
