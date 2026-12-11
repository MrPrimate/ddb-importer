import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Speaking Stone (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): a gnome with the
 * Mark of Scribing touches the stone and casts sending from it as an action, to any other speaking
 * stone whose location or symbols they know (no stated limit, so at will). The cast, DDB's item
 * spell or the one read from the description, replaces the description utility.
 */
export default class SpeakingStone extends DDBEnricherData {

  static SPELL = "Sending";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      [SpeakingStone.SPELL]: {
        activation: actionActivation("A gnome with the Mark of Scribing touching the stone"),
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "Another speaking stone whose location or symbols you know",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
        }),
      },
    });
  }

}
