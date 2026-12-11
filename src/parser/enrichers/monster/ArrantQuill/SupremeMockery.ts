import ViciousMockery from "../Generic/ViciousMockery";

/**
 * "must succeed on a DC 17 Wisdom saving throw or take 66 (12d10) psychic damage and have
 * disadvantage on the next attack roll it makes before the end of its next turn": the Vicious
 * Mockery cantrip's Disadvantage effect on a failed save, named for this action.
 */
export default class SupremeMockery extends ViciousMockery {

  override get effects(): IDDBEffectHint[] {
    return super.effects.map((effect) => ({ ...effect, name: this.name }));
  }

}
