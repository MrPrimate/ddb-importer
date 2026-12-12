import Pounce from "../Generic/Pounce";

/**
 * Unrelenting Charge: the Pounce save, with the Prone the parser does not read from DDB's "DC 20
 * Strength saving thrown or be knocked prone".
 */
export default class UnrelentingCharge extends Pounce {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Status: Prone",
        statuses: ["Prone"],
      },
    ];
  }

}
