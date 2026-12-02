import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Helm of Disjunction (Legendary Magic Items): as an action, an antimagic pulse in a 300-foot
 * sphere destroys potions and scrolls, suppresses other magic items for 1 minute and ends spells
 * touching it (the activity's condition). Its Wave of Force is the save: each creature within 30
 * feet makes a DC 15 Strength save or is knocked Prone. One use, restored by hand after 1d4 days.
 */
export default class HelmOfDisjunction extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Antimagic Pulse",
      activationType: "action",
      activationCondition: "A 300-foot pulse: potions and scrolls in it are destroyed, other magic items (not artifacts or those you carry) are suppressed for 1 minute, and spells touching it end. Restore the use after 1d4 days",
      addItemConsume: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { onSave: "none", parts: [] },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Wave of Force: Prone",
      statuses: ["Prone"],
      options: { transfer: false, durationSeconds: null, expiry: null },
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
