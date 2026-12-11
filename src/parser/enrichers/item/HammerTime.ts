import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, itemUses, weaponRange } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Hammer Time (Heliana's Guide to Monster Hunting: Part 1), every weapon record: 3 charges (Uncommon)
 * or 7 (Very Rare), all back at dawn. Chronal Blink spends a charge as a Bonus Action; the next
 * creature hit within the minute makes a DC 15 or 16 Charisma save (Shunt) or vanishes until the end
 * of your next turn. Very Rare's Detachable Eye watches for an hour, once a dawn. DDB's unsuffixed
 * record reads as Uncommon.
 */
export default class HammerTime extends WeaponProperties {

  static BLINK = "Chronal Blink";

  static SHUNT = "Chronal Blink: Shunt";

  tier<T>(values: { uncommon: T; "very rare": T }): T {
    return rarityValue(this.recordName, values);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const result = [
      itemFeature(HammerTime.BLINK, {
        activationType: "bonus",
        condition: "Twist the pommel: the next creature you hit with this weapon within the minute must save",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      }),
      itemProperty(HammerTime.SHUNT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["cha"], dc: this.tier({ uncommon: "15", "very rare": "16" }) },
        condition: "The next creature you hit within a minute of Chronal Blink. On a failure it vanishes, reappearing in its space (or the nearest unoccupied space) at the end of your next turn",
        range: weaponRange(this),
        data: { duration: activityDuration({ units: "round", value: "1" }) },
      }),
    ];
    if (this.tier({ uncommon: false, "very rare": true })) {
      result.push(itemFeature("Detachable Eye", {
        activationType: "action",
        condition: "Place the eye on a surface: you see what it sees through the weapon's eye, until it teleports back after the hour",
        period: "dawn",
        duration: activityDuration({ units: "hour", value: "1" }),
      }));
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: HammerTime.BLINK,
        activityMatch: HammerTime.BLINK,
        options: { transfer: false, description: "The next creature you hit with Hammer Time within the minute must make the Shunt save. Remove this effect after that hit." },
      },
      {
        name: "Shunted Forward in Time",
        activityMatch: HammerTime.SHUNT,
        options: { transfer: false, expiry: "sourceEnd", description: "You have vanished, and reappear in the space you left (or the nearest unoccupied space) at the end of the wielder's next turn." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, this.tier({ uncommon: "3", "very rare": "7" }), [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
