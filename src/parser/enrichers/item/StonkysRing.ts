import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Stonky's Ring (Candlekeep Mysteries): telekinesis at will, on objects that aren't worn or carried
 * only (the cast's object target replaces the spell's creature or object). Command of Stonky's skitterwidgets is the DM's to run.
 */
export default class StonkysRing extends DDBEnricherData {

  static SPELL = "Telekinesis";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  /** The cast, DDB's item spell or the one read from the description, is free and limited to unattended objects. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [StonkysRing.SPELL] });
    setItemCastDetails(this.data, {
      [StonkysRing.SPELL]: {
        activation: actionActivation("Only objects that aren't being worn or carried"),
        // overrides the spell's creature-or-object target, so no creature is offered
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "An object that isn't being worn or carried",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }),
      },
    });
  }

}
