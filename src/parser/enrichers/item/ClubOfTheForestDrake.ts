import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemCheck, itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, activityTemplate, instantDuration, selfRange, specialRange } from "../data/ActivityShapes";

/**
 * Club of the Forest Drake (The Griffon's Saddlebag: Book Two): once per dawn, an action and the
 * command word raise thorns and vines in a 15-foot cone: a DC 13 Dexterity save or 2d6 slashing and
 * Grappled for up to 1 minute. A grappled creature escapes with an action and a DC 13 Strength or
 * Dexterity check, and takes 1d6 piercing at the end of each of its turns (its own damage roll;
 * DDB's restriction attack).
 */
export default class ClubOfTheForestDrake extends WeaponProperties {

  static WAVE = "Wave of Thorns";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const escapes = (["str", "dex"] as const).map((ability) => {
      const check = itemCheck(ability === "str" ? "Escape the Vines" : "Escape the Vines (Dexterity)", {
        ability,
        dc: "13",
        condition: "A grappled creature uses its action: a Strength or Dexterity check (its choice), freeing itself on a success",
      });
      // the check is the grappled creature's, wherever the wielder has since moved
      foundry.utils.setProperty(check, "overrides.data.range", { value: null, units: "spec", special: "A creature grappled by the vines", override: true });
      return check;
    });
    return [
      itemProperty(ClubOfTheForestDrake.WAVE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["slashing"] })],
        onSave: "none",
        activationType: "action",
        condition: "Speak the command word and strike the ground",
        template: activityTemplate({ type: "cone", size: "15" }),
        range: selfRange(),
        charges: "1",
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
      itemProperty("Constricting Vines", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["piercing"] })],
        condition: "At the end of each of a grappled creature's turns",
        template: "creature",
        range: specialRange("A creature grappled by the vines"),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      ...escapes,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Club of the Forest Drake: Grappled",
        activityMatch: ClubOfTheForestDrake.WAVE,
        statuses: ["Grappled"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Grappled by thorns and vines for up to 1 minute; takes 1d6 piercing damage at the end of each of its turns. It can use its action to make a DC 13 Strength or Dexterity check, freeing itself on a success.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
