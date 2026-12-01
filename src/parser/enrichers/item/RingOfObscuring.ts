import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Ring of Obscuring (Explorer's Guide to Wildemount): 3 charges, 1d3 back at dawn (DDB's uses). An
 * action and 1 charge cast fog cloud, centered on you when it first appears and lasting 1 minute
 * without concentration: a 20-foot sphere placed on the wearer that does not follow them.
 */
export default class RingOfObscuring extends DDBEnricherData {

  static SPELL = "Fog Cloud";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(RingOfObscuring.SPELL)) return [];
    return [itemCast(RingOfObscuring.SPELL, { charges: 1 })];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      [RingOfObscuring.SPELL]: {
        activation: { type: "action", value: 1, condition: "" },
        range: { value: "", units: "self" },
        ignoreProperties: ["concentration"],
        duration: { value: "1", units: "minute", special: "" },
        target: {
          template: { count: "1", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" },
          affects: { count: "", type: "", choice: false, special: "" },
          prompt: true,
        },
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
