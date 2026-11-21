import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * Exploring Eberron Thoughtsinger. Superior Telepathy makes the Mind Link telepathy 120 feet or 10
 * times your level, whichever is higher; DDB carries it as prose, so a transfer effect puts it on
 * the sheet, as Boon of Communication does. Thoughtsong is description only and Telepathic Aid is
 * DDB's utility. Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class Thoughtsinger extends Generic {

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Superior Telepathy",
        options: { transfer: true },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("max(120, 10 * @details.level)", 20, "system.traits.languages.communication.telepathy.value"),
        ],
      },
    ];
  }

}
