import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses, weaponRange } from "./_ItemActivities";
import { activityTemplate, feetRange } from "../data/ActivityShapes";

/**
 * Starcrossed bows and crossbows: a charge on a ranged hit bursts the bolt in a flash; the target
 * and every creature within 10 feet of it make a Constitution save or are Blinded until the end of
 * your next turn. The 3 charges come back at dawn, which DDB's weapon records leave out. The
 * weapon conjures its own bolts, so the ammunition and loading properties DDB's base keeps go.
 */
export default class StarcrossedWeapon extends WeaponProperties {

  static FLASH = "Starburst";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(StarcrossedWeapon.FLASH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        condition: "When you hit with a ranged attack: the target and every creature within 10 feet of it",
        template: activityTemplate({ type: "sphere", size: "10" }),
        // the generic "bow or crossbow" record parses as ammunition and has no range of its own
        range: this.data.type === "weapon" ? weaponRange(this) : feetRange("150"),
        charges: "1",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{ name: "Starburst", activityMatch: StarcrossedWeapon.FLASH, statuses: ["Blinded"], options: { transfer: false, expiry: "sourceEnd" } }];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon") return;
        const system = enricher.data.system as { properties?: string[]; ammunition?: { type?: string } };
        system.properties = (system.properties ?? []).filter((property) => !["amm", "lod"].includes(property));
        if (system.ammunition) system.ammunition.type = "";
      },
    };
  }

}
