import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Bracers of Celerity (Phandelver and Below: The Shattered Obelisk): all your speeds increase by 10
 * feet (DDB's modifier raised only the walking speed), and Advantage on saves to avoid or end the
 * Paralyzed or Restrained condition on yourself (AC5e: automatic on a save whose rider statuses
 * include either, an opt-in on a save to end one).
 */
export default class BracersOfCelerity extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Bracers of Celerity",
      changes: [helper.movementBonusChange("10", 20)],
      ac5eChanges: [
        helper.ac5eChange("riderStatuses.paralyzed || riderStatuses.restrained", 20, "flags.automated-conditions-5e.save.advantage"),
        helper.ac5eChange(
          "optin; name=Bracers of Celerity; description=A saving throw to end the Paralyzed or Restrained condition; (rollingActor.statuses.paralyzed || rollingActor.statuses.restrained) && !riderStatuses.paralyzed && !riderStatuses.restrained",
          20,
          "flags.automated-conditions-5e.save.advantage",
        ),
      ],
      options: {
        transfer: true,
        description: "All your speeds increase by 10 feet, and you have Advantage on saving throws to avoid or end the Paralyzed or Restrained condition on yourself.",
      },
    }];
  }

}
