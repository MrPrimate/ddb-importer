import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Stonky's Ring (Candlekeep Mysteries): telekinesis at will, on objects that aren't worn or carried
 * only (the cast's object target replaces the spell's creature or object). Command of Stonky's skitterwidgets is the DM's to run.
 */
export default class StonkysRing extends DDBEnricherData {

  static SPELL = "Telekinesis";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(StonkysRing.SPELL)
      ? []
      : [itemCast(StonkysRing.SPELL)];
  }

  /** The cast, built or shipped, is free and limited to unattended objects. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [StonkysRing.SPELL] });
    setItemCastDetails(this.data, {
      [StonkysRing.SPELL]: {
        activation: { type: "action", value: 1, condition: "Only objects that aren't being worn or carried" },
        // overrides the spell's creature-or-object target, so no creature is offered
        target: {
          affects: { count: "1", type: "object", choice: false, special: "An object that isn't being worn or carried" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    });
  }

}
