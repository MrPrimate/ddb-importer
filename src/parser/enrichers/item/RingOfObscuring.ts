import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityRange, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ring of Obscuring (Explorer's Guide to Wildemount): 3 charges, 1d3 back at dawn (DDB's uses). An
 * action and 1 charge cast fog cloud (DDB's item spell or the one read from the description), centered on you when it first appears and lasting 1 minute
 * without concentration: a 20-foot sphere placed on the wearer that does not follow them.
 */
export default class RingOfObscuring extends DDBEnricherData {

  static SPELL = "Fog Cloud";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      [RingOfObscuring.SPELL]: {
        activation: actionActivation(),
        range: activityRange({ units: "self", value: "" }),
        ignoreProperties: ["concentration"],
        duration: durationPatch({ units: "minute", value: "1", special: "" }),
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" }),
          prompt: true,
        }),
      },
    });
    for (const activity of Object.values(data.system?.activities ?? {})) {
      if (activity.type !== "cast") continue;
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
      activity.uses = { spent: 0, max: "", recovery: [] };
    }
  }

}
