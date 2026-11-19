import _FrightenedSaveAdvantage from "./_FrightenedSaveAdvantage";

/** Northlands Blessing of Tyr: Bravery is Advantage on saves to avoid or end Frightened; Justicar is DDB's save activity. */
export default class BlessingOfTyr extends _FrightenedSaveAdvantage {

  get effectName(): string {
    return "Bravery";
  }

}
