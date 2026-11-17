import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR The Art of Smoking: smoking a pipe grants inspiration a Proficiency Bonus number of times per
 * long rest; DDB ships the action with a single use. Pipe expertise comes from DDB.
 */
export default class TheArtOfSmoking extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({ type: "feat", name: "The Art of Smoking", max: "@prof", period: "lr" }),
    };
  }

}
