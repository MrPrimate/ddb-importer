import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Potion of Psionic Fortitude (Phandelver and Below: The Shattered Obelisk): for 1 hour after
 * drinking it, Advantage on saves to avoid or end the Charmed or Stunned condition on yourself
 * (AC5e: automatic on a save whose rider statuses include either, an opt-in on a save to end one).
 */
export default class PotionOfPsionicFortitude extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Psionic Fortitude",
      ac5eChanges: [
        helper.ac5eChange("riderStatuses.charmed || riderStatuses.stunned", 20, "flags.automated-conditions-5e.save.advantage"),
        helper.ac5eChange(
          "optin; name=Psionic Fortitude; description=A saving throw to end the Charmed or Stunned condition; (rollingActor.statuses.charmed || rollingActor.statuses.stunned) && !riderStatuses.charmed && !riderStatuses.stunned",
          20,
          "flags.automated-conditions-5e.save.advantage",
        ),
      ],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "Advantage on saving throws to avoid or end the Charmed or Stunned condition on yourself.",
      },
    }];
  }

}
