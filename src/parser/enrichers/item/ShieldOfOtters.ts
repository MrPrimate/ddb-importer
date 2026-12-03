import CompanionShield from "./_CompanionShield";

/** Shield of Otters (Book of Ebon Tides): summons a pair of otters (giant weasels); speak with aquatic mammals. */
export default class ShieldOfOtters extends CompanionShield {

  get summonName(): string {
    return "Summon Otters";
  }

  get summonCondition(): string {
    return "Speak the command word: a pair of otters (giant weasel statistics) scouts water and riverbanks, warns you of enemies and keeps watch, fleeing if attacked; recharges only after you leave fish, shellfish or similar food on the shield during a short rest";
  }

}
