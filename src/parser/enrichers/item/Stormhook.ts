import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import utils from "../../../lib/Utils";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Stormhook (Northlands Worldbook), each "Stormhook <weapon>" record and the "Stormhook" root (typed
 * as ammunition, so it gets nothing). A creature you hit with a ranged attack made with the weapon is
 * pulled 10 feet closer, and a Fly Speed it has drops to 0 until the start of its next turn (Storm
 * Hook, applying Stormhook: Grounded); DDB's modifier reads as the wielder's own Fly Speed, so it is
 * dropped. The weapon returns to your hand after a ranged attack: the Returning property.
 */
export default class Stormhook extends WeaponProperties {

  static HOOK = "Storm Hook";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [
      itemProperty(Stormhook.HOOK, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "You hit a creature with a ranged attack made with the weapon: it is pulled 10 feet closer to you, and a Fly Speed it has is 0 until the start of its next turn",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: {
          visibility: { requireMagic: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    return [{
      name: "Stormhook: Grounded",
      activityMatch: Stormhook.HOOK,
      changes: [DDBEnricherData.ChangeHelper.overrideChange("0", 30, "system.attributes.movement.speeds.fly")],
      options: { transfer: false, durationSeconds: 6, expiry: "targetStart", description: "Fly Speed 0 until the start of this creature's next turn." },
    }];
  }

  override async cleanup(): Promise<void> {
    if (!this.isWeapon) return;
    const system = this.data.system as { properties?: string[] };
    system.properties = utils.addToProperties(system.properties ?? [], "ret");
  }

}
