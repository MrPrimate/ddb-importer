import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";

/**
 * Pick and Pocket (The Griffon's Saddlebag: Book Two): a +1 dagger (DDB's) that can be part of a set of
 * thieves' tools, adding +1 to thieves' tools checks to pick a lock when it is (an AC5e opt-in, or a
 * disabled effect without AC5e, in place of DDB's always-on +1 to Dexterity checks). Holding an object
 * up to 1 foot on a side and 10 pounds in the other hand, an action and its command word shunt the
 * object into a demiplane, one at a time (Pocket Object); twisting it back on your turn (no action),
 * or letting go of the dagger, returns it to your free hand or your feet (Retrieve Object).
 */
export default class PickAndPocket extends WeaponProperties {

  static LOCK = "Pick and Pocket: Lock Picking";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Pocket Object", {
        activationType: "action",
        condition: "Holding the dagger in one hand and an object no more than 1 foot on a side and 10 pounds in the other: speak the command word and twist the dagger like a key. The demiplane holds one object at a time",
      }),
      itemFeature("Retrieve Object", {
        activationType: "none",
        condition: "On your turn, twist the dagger the other way (or stop holding it): the object reappears in your free hand, or at your feet",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "+1 to ability checks made with thieves' tools to pick open a lock, using the dagger as part of the set.";
    return [
      {
        name: PickAndPocket.LOCK,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("bonus=1; optin; tool.thief; name=Pick and Pocket; description=Picking a lock with the dagger as part of your thieves' tools", 20, "flags.automated-conditions-5e.check.bonus")],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: PickAndPocket.LOCK,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("1", 20, "system.tools.thief.roll.bonus")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect while you pick a lock with it.` },
      },
    ];
  }

  // DDB's only effect grants the +1 to every Dexterity check
  override get clearAutoEffects(): boolean {
    return true;
  }

}
