import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Doom Bloom (The Griffon's Saddlebag: Book Two): an action inhales its pollen to duplicate scrying
 * (DC 15), once per 24 hours (the item's use, a `day` period). If the target fails, the flower is
 * destroyed; if it succeeds, painful visions last until the start of your next turn and then deal
 * 6d6 psychic to you. A picked flower withers after 1d6 + 1 days (by hand).
 */
export default class DoomBloom extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Visions of Doom",
      activationType: "special",
      activationCondition: "When the scrying target succeeds on its saving throw: you witness visions of your death until the start of your next turn, then take this damage; the flower isn't destroyed",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: instantDuration(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Scrying", charges: 1, dc: 15 }]);
    setItemCastDetails(this.data, {
      Scrying: {
        activation: actionActivation("Inhale the pollen and name a creature or location on your plane: if the target fails its save, the flower explodes and is destroyed"),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
