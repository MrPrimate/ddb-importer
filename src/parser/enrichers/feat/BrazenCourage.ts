import _FrightenedSaveAdvantage from "./_FrightenedSaveAdvantage";

/** Northlands Brazen Courage: Staunch Will is Advantage on saves against Frightened; ending it as a Bonus Action is DDB's action. */
export default class BrazenCourage extends _FrightenedSaveAdvantage {

  get effectName(): string {
    return "Staunch Will";
  }

}
