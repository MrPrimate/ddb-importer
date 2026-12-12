import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { damagePatch } from "../data/ActivityShapes";

export default class NeedlerPistol extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      addItemConsume: true,
      data: {
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "consumable",
      parsingType: "wondrous",
      systemType: {
        value: "wondrous",
      },
    };
  }

  override get override(): IDDBOverrideData {
    // DDB's spent count on a first import, Foundry's after
    return itemUses(this, "10");
  }

}
