import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";

/**
 * Battle Tax (The Griffon's Saddlebag: Book One): a +1 battleaxe (DDB's bonus). A natural 20 against
 * a Small or larger enemy earns gold pieces equal to the attack's damage (Golden Strike), then not
 * again for 12 hours: its own use, restored by hand as dnd5e has no 12-hour recovery.
 */
export default class BattleTax extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const strike = itemFeature("Golden Strike", {
      condition: "You roll a 20 on the d20 for an attack roll with the axe against a Small or larger enemy: gain gold pieces equal to the attack's damage, in your purse or bursting from the target. Restore this use after 12 hours",
    });
    foundry.utils.setProperty(strike, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(strike, "overrides.addActivityConsume", true);
    foundry.utils.setProperty(strike, "overrides.data.uses", { spent: 0, max: "1", recovery: [] });
    // only a natural 20 earns the gold; midi would otherwise spend the use on every hit
    foundry.utils.setProperty(strike, "overrides.data.midiProperties", { otherActivityCompatible: false });
    return [strike];
  }

}
