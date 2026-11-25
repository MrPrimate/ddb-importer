import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB's Incapacitated carries no duration; the text ends it at the end of the target's next turn.
 * The level of contamination the caster gains is recorded by hand.
 */
export default class DeleriumBlast extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Delerium Blast: Incapacitated",
        statuses: ["Incapacitated"],
        options: {
          expiry: "targetEnd",
          description: "Incapacitated until the end of its next turn.",
        },
      },
    ];
  }

}
