import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails } from "./_ItemActivities";

const NATURAL_ONE = "You roll a 1 on a Dexterity (Sleight of Hand) check to pick a lock with the lock pick: it casts knock on the lock, then turns to dust. If you change that roll, it becomes nonmagical instead and casts nothing";

/**
 * Locksmith's Bane (The Griffon's Saddlebag: Book One): +3 to Dexterity (Sleight of Hand) checks to pick
 * a lock with it (a disabled toggle in place of DDB's always-on bonus). A roll of 1 casts knock on the
 * lock and destroys the pick (DDB's cast, made a special activation).
 */
export default class LocksmithsBane extends DDBEnricherData {

  static CASTS = [{ spell: "Knock", activationType: "special" as TActivationCost, condition: NATURAL_ONE }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(LocksmithsBane.CASTS);
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Locksmith's Bane: Picking a Lock",
      changes: [DDBEnricherData.ChangeHelper.addChange("3", 20, "system.skills.slt.roll.bonus")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "+3 to Dexterity (Sleight of Hand) checks made with the lock pick to pick a lock. Enable this effect for such a check.",
      },
    }];
  }

  // DDB's only effect is the always-on bonus the toggle replaces
  override get clearAutoEffects(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { Knock: { activation: { type: "special", value: null, condition: NATURAL_ONE } } });
    dropCastFallbacks(this, ["Knock"]);
  }

}
