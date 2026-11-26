import DDBEnricherData from "../data/DDBEnricherData";

/** The caster is invisible until the end of their next turn, or until they attack or cast a spell. */
export default class Transparency extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Transparency: Invisible",
        statuses: ["Invisible"],
        options: {
          expiry: "sourceEnd",
          description: "Invisible, and your steps make no sound, until the end of your next turn. The spell ends early if you attack or cast a spell.",
        },
        daeSpecialDurations: ["1Attack", "1Spell"],
      },
    ];
  }

}
