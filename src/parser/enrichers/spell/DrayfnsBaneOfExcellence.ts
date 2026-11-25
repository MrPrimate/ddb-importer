import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed save applies a tracker: the target's next d20 Test with a natural 20 has no effect,
 * and the cantrip turns one more natural 20 into a failure at 5th, 11th and 17th level.
 */
export default class DrayfnsBaneOfExcellence extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Drayfn's Bane of Excellence",
        options: {
          description: "Your next ability check, attack roll or saving throw that rolls a natural 20 within the duration fails to have any effect (two natural 20s from a 5th-level caster, three from 11th, four from 17th).",
        },
      },
    ];
  }

}
