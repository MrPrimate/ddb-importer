import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setThrownAttackMode, thrownDamageAttack } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Songsteel (Northlands Worldbook), every "Songsteel <weapon, armor or shield>" record. Calling out to
 * Volund is a Bonus Action, once per Long Rest, lasting until the end of your next turn:
 * - a weapon gains a +5 bonus to its damage rolls (a damage rule limited to this weapon's rolls);
 * - armor (and the typeless "Songsteel Armor" root) reduces the damage of attacks that hit you by 5
 *   (a damage reduction on every type, so other damage is restored by hand);
 * - a shield gives a +5 bonus to AC.
 * The "Songsteel Weapon" root is typed as ammunition and gets nothing.
 */
export default class Songsteel extends DDBEnricherData {

  static CALL = "Call to Volund";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  get isShield(): boolean {
    return this.data.type === "equipment" && foundry.utils.getProperty(this.data, "system.type.value") === "shield";
  }

  get isArmor(): boolean {
    return this.data.type === "equipment" && !this.isShield;
  }

  override get type(): IDDBActivityType | null {
    return this.isWeapon ? null : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon && !this.isArmor && !this.isShield) return [];
    return [itemFeature(Songsteel.CALL, {
      activationType: "bonus",
      condition: this.isWeapon ? "While wielding the weapon" : this.isShield ? "While holding the shield" : "While wearing the armor",
      period: "lr",
      duration: specialDuration("Until the end of your next turn"),
      effects: true,
    }), ...(this.isWeapon ? thrownDamageAttack(this) : [])];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // sourceEnd skips the turn the bonus action applies it on, so it lasts to the end of your next turn
    const options = { transfer: false, durationSeconds: null, expiry: "sourceEnd" as const };
    if (this.isWeapon) {
      return [{
        name: "Songsteel: Call to Volund",
        activityMatch: Songsteel.CALL,
        changes: [helper.ruleBonusChange("damage", "5", { conditions: [this.selfIdentifierFilter] })],
        options: { ...options, description: "A +5 bonus to damage rolls with the songsteel weapon until the end of your next turn." },
      }];
    }
    if (this.isShield) {
      return [{
        name: "Songsteel: Call to Volund",
        activityMatch: Songsteel.CALL,
        changes: [helper.unsignedAddChange("5", 20, "system.attributes.ac.bonus")],
        options: { ...options, description: "A +5 bonus to AC until the end of your next turn." },
      }];
    }
    if (this.isArmor) {
      return [{
        name: "Songsteel: Call to Volund",
        activityMatch: Songsteel.CALL,
        changes: [helper.signedAddChange("-5", 20, "system.traits.dm.amount.ALL")],
        options: {
          ...options,
          description: "Until the end of your next turn you take 5 less damage from attacks that hit you. The reduction applies to all damage here, so add it back for damage that did not come from an attack.",
        },
      }];
    }
    return [];
  }

  override async cleanup(): Promise<void> {
    setThrownAttackMode(this);
  }

}
