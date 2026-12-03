import CompanionShield from "./_CompanionShield";

/** Shield of Crows (Book of Ebon Tides): summons a swarm of ravens; speak with crows and other corvids. */
export default class ShieldOfCrows extends CompanionShield {

  get summonName(): string {
    return "Summon Ravens";
  }

  get summonCondition(): string {
    return "Speak the command word: a swarm of ravens scouts, warns you of enemies and keeps watch, fleeing if attacked; recharges only after you leave bread, dried meat or similar food on the shield during a short rest";
  }

}
