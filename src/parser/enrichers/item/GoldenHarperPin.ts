import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, activityRange, durationPatch, targetPatch } from "../data/ActivityShapes";

/**
 * Golden Harper Pin (Forgotten Realms: Adventures in Faerûn): while wearing it you can cast nondetection
 * on yourself, lasting until you end it, remove the pin or end your attunement. A free self cast
 * (DDB's item spell or the one read from the description) in place of the parsed utility.
 */
export default class GoldenHarperPin extends DDBEnricherData {

  static SPELL = "Nondetection";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { unlimited: [GoldenHarperPin.SPELL] });
    setItemCastDetails(data, {
      [GoldenHarperPin.SPELL]: {
        activation: actionActivation("While wearing the pin, on yourself"),
        duration: durationPatch({ units: "perm", value: "" }),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({ type: "self", count: "", choice: false }),
      },
    });
  }
}
