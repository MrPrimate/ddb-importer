import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Speaking Stone (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): a gnome with the
 * Mark of Scribing touches the stone and casts sending from it as an action, to any other speaking
 * stone whose location or symbols they know (no stated limit, so at will). The cast replaces the
 * description utility.
 */
export default class SpeakingStone extends DDBEnricherData {

  static SPELL = "Sending";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(SpeakingStone.SPELL)) return [];
    return [itemCast(SpeakingStone.SPELL)];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      [SpeakingStone.SPELL]: {
        activation: { type: "action", value: 1, condition: "A gnome with the Mark of Scribing touching the stone" },
        target: {
          affects: { type: "object", count: "1", choice: false, special: "Another speaking stone whose location or symbols you know" },
          template: { type: "", size: "", units: "ft", count: "", contiguous: false },
        },
      },
    });
  }

}
