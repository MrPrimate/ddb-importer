import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemCast, itemProperty, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Blade of Avernus: a +3 longsword (DDB's modifier) that functions as a vorpal sword, so it
 * ignores resistance to slashing damage, the Vorpal Sword's damage rule. An action points it at a
 * devil within 60 feet, which makes a DC 22 Charisma save or is charmed for 1 hour (Command Devil,
 * replacing the parser's unnamed save and its two charmed effects), and an action casts word of
 * recall, with no stated limit, whose card names Infernal Recall's destination. The random properties are the DM's, and the attack loses the
 * charm's hour the parser gave it.
 */
export default class BladeOfAvernus extends WeaponProperties {

  static COMMAND = "Command Devil";

  static RECALL = "Word of Recall";

  override get activity(): IDDBActivityData {
    return { noeffect: true, data: { duration: { value: null, units: "", special: "", override: true } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = [
      itemProperty(BladeOfAvernus.COMMAND, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], formula: "22" },
        activationType: "action",
        condition: "Point the sword at one devil you can see; a charmed devil follows your orders, and an order it perceives as suicidal ends the effect and this power against that devil",
        range: { value: "60", units: "ft" },
        data: { duration: { value: "1", units: "hour", special: "", override: true } },
      }),
    ];
    if (!shippedItemSpellNames(this).includes(BladeOfAvernus.RECALL)) {
      activities.push(itemCast(BladeOfAvernus.RECALL));
    }
    return activities;
  }

  // Infernal Recall's destination, on the shipped or the built cast
  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastDetails(data, {
      [BladeOfAvernus.RECALL]: {
        activation: {
          type: "action",
          value: 1,
          condition: "Infernal Recall: creatures transported appear within 30 feet of the current ruler of Avernus, or in a sanctuary you designate if you rule Avernus",
        },
      },
    });
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...DDBEnricherData.damageRuleEffect(
        "Blade of Avernus: Ignore Slashing Resistance",
        DDBEnricherData.ChangeHelper.ignoreResistanceChanges("slashing", { conditions: this.selfIdentifierFilter }),
      ),
      {
        name: "Blade of Avernus: Charmed",
        activityMatch: BladeOfAvernus.COMMAND,
        statuses: ["Charmed"],
        options: { transfer: false, durationSeconds: 3600, description: "Charmed by the sword's wielder for 1 hour, following their orders to the best of its ability." },
      },
    ];
  }

}
