import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponRange } from "./_ItemActivities";
import { damagePatch, feetRange } from "../data/ActivityShapes";

/**
 * Covolt Scythe (The Griffon's Saddlebag: Book Two): an extra 1d8 lightning on every hit against a
 * creature (which DDB leaves out). Once on each of your turns when you hit a creature, an arc lashes
 * a different creature within 10 feet of the target: DC 15 Dexterity or 1d8 lightning.
 */
export default class CovoltScythe extends WeaponProperties {

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      primaryOnly: true,
      data: {
        damage: damagePatch({
          includeBase: true,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["lightning"] })],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the arc reaches a creature within 10 feet of the one the scythe hit
    const reach = weaponRange(this);
    return [
      itemProperty("Arc Lightning", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["lightning"] })],
        onSave: "none",
        condition: "Once on each of your turns when you hit a creature with this weapon: a different creature within 10 feet of the target",
        range: feetRange(`${Number(reach.value) + 10}`),
        noeffect: true,
      }),
    ];
  }

}
