import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The rod left behind is snapped by another creature with a Strength check, which the parser reads
 * as the save's ability. The burst's save is the Dexterity one in its own sentence.
 */
export default class BlazeRod extends _MonsterFeatureSupport {

  get burstSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bmust make a DC \d+ \w+ saving throw\b/i).test(sentence)) ?? "";
  }

  override get activity(): IDDBActivityData | null {
    const save = this.save(this.burstSentence);
    if (!save) return null;
    const snap = (/\bwith a successful (DC \d+ \w+ check)\b/i).exec(this.text)?.[1];
    return {
      activationType: "special",
      activationCondition: `A creature snaps the rod as an action${snap ? ` with a successful ${snap}` : ""}`,
      data: { save },
    };
  }

}
