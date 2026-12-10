import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { itemCheck, itemProperty } from "./_ItemActivities";
import { couatlFlight, dropCouatlAutoFlight } from "./_CouatlFlight";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Couatl Herald's Lash (The Griffon's Saddlebag: Book One): a +1 whip (DDB's bonus) with the Light
 * property, attuned by a good creature. Once on each of your turns, in place of an attack of the
 * Attack action, it binds a Medium or smaller creature within reach: DC 15 Dexterity, on a failure
 * Grappled and 1d4 bludgeoning, or Restrained if the whip already grapples it (Bind, with both
 * effects). An action and a DC 15 Strength (Athletics) or Dexterity (Acrobatics) check frees it
 * (Escape the Lash), as does moving more than 10 feet away or dropping the whip. Flight of the
 * Couatls: a disabled effect to enable with three such items attuned.
 */
export default class CouatlHeraldsLash extends WeaponProperties {

  static BIND = "Bind";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const escape = itemCheck("Escape the Lash", {
      ability: "str",
      skill: "ath",
      dc: "15",
      condition: "A creature Grappled or Restrained by the whip, using its action: Strength (Athletics) or Dexterity (Acrobatics)",
    });
    foundry.utils.setProperty(escape, "build.checkOverride.associated", ["ath", "acr"]);
    foundry.utils.setProperty(escape, "build.checkOverride.ability", "");
    foundry.utils.setProperty(escape, "overrides.data.range", { value: null, units: "spec", special: "The bound creature", override: true });
    foundry.utils.setProperty(escape, "overrides.data.midiProperties", { otherActivityCompatible: false });
    const bind = itemProperty(CouatlHeraldsLash.BIND, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["dex"], formula: "15" },
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "bludgeoning" })],
      onSave: "none",
      condition: "Once on each of your turns, in place of one attack of the Attack action: a Medium or smaller creature within the whip's reach. Apply Grappled, or Restrained instead (removing Grappled) if the whip already grapples it. Until it ends, you can't use the whip against another target",
      range: { value: "10", units: "ft" },
      data: {
        duration: specialDuration("Until it escapes, you move more than 10 feet away or drop the whip"),
        // midi applies every linked effect unless it asks which one
        midiProperties: { otherActivityCompatible: false, chooseEffects: true },
      },
    });
    return [bind, escape];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const description = "Bound by the couatl whip. An action and a DC 15 Strength (Athletics) or Dexterity (Acrobatics) check ends it, as does the wielder moving more than 10 feet away or dropping the whip.";
    return [
      {
        name: "Couatl Herald's Lash: Grappled",
        activityMatch: CouatlHeraldsLash.BIND,
        statuses: ["Grappled"],
        options: { transfer: false, durationSeconds: null, expiry: null, description },
      },
      {
        name: "Couatl Herald's Lash: Restrained",
        activityMatch: CouatlHeraldsLash.BIND,
        statuses: ["Restrained"],
        options: { transfer: false, durationSeconds: null, expiry: null, description },
      },
      couatlFlight(),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "lgt");
        dropCouatlAutoFlight(enricher.data);
      },
    };
  }

}
