import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { activityTemplate, limitedUses, selfRange } from "../data/ActivityShapes";

/**
 * Chitinous Club of c'Naazo: Venomous Spray, a 15 foot cone of poison once per short or long
 * rest - a Dexterity save for 3d6 poison, half on a success.
 */
export default class ChitinousClubOfCNaazo extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Venomous Spray", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "14" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["poison"] })],
        onSave: "half",
        activationType: "action",
        template: activityTemplate({ type: "cone", size: "15" }),
        range: selfRange(),
        uses: limitedUses({ max: "1", period: "sr" }),
        noeffect: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return this.noItemUses;
  }

}
