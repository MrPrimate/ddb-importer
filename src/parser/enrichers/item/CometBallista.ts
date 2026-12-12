import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, itemUses, weaponRange } from "./_ItemActivities";
import { activityTemplate, damagePatch, feetRange } from "../data/ActivityShapes";

/**
 * Comet Ballista (The Griffon's Saddlebag: Book Two): fires sling bullets (its ammunition type) for
 * bludgeoning damage (DDB's) and an extra 1d6 cold on every hit (which DDB leaves out). The first ranged hit on each of
 * your turns makes each creature within 10 feet of the target save (DC 13 Constitution) or take
 * 1d6 cold. Hailing Comets, once per dawn: an action fires a bullet into the air over a point
 * within 120 feet, a 20-foot-radius, 40-foot-high cylinder, DC 13 Dexterity for 8d6 cold, half on
 * a success.
 */
export default class CometBallista extends WeaponProperties {

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      primaryOnly: true,
      data: {
        damage: damagePatch({
          includeBase: true,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["cold"] })],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Comet Trail", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["cold"] })],
        onSave: "none",
        condition: "The first time you hit a target on each of your turns with a ranged attack using this weapon: each creature within 10 feet of the target",
        template: activityTemplate({ type: "radius", size: "10" }),
        range: weaponRange(this),
        noeffect: true,
      }),
      itemProperty("Hailing Comets", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, types: ["cold"] })],
        onSave: "half",
        activationType: "action",
        condition: "Fire the crossbow into the air and speak its command word: the sling bullet is destroyed (deduct it by hand) and comets fall on a point you can see",
        template: activityTemplate({ type: "cylinder", size: "20", height: "40" }),
        range: feetRange("120"),
        charges: "1",
        noeffect: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        // a heavy crossbow base that fires sling bullets instead of bolts
        foundry.utils.setProperty(enricher.data, "system.ammunition.type", "slingBullet");
      },
    };
  }

}
