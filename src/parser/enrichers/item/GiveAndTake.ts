import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemHeal, itemProperty, itemUses, offMidiHitPath } from "./_ItemActivities";
import { activityTemplate, specialRange } from "../data/ActivityShapes";

/**
 * Give and Take (The Griffon's Saddlebag: Book One): a chained pair of scimitars with 10 charges
 * between them, 1d6 + 4 back daily at midday (item uses DDB lacks; a daily recovery). The Light
 * property's extra attack adds your ability modifier to its damage (text). On a hit, a charge creates
 * the blade's effect: Give grants you and all other creatures within 5 feet of the target 2d6
 * Temporary Hit Points (Give); Take deals 2d6 Necrotic damage to the target (Take), you and all other
 * creatures within 5 feet of it taking half as much (by hand).
 */
export default class GiveAndTake extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      itemHeal("Give", DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["temphp"] }), {
        condition: "You hit a creature with Give (the mithral blade): you and all other creatures within 5 feet of the target, other than the target, gain the Temporary Hit Points",
        template: activityTemplate({ count: "1", type: "radius", size: "5" }) as I5eActivityTarget["template"],
        range: specialRange("The creature hit"),
        charges: "1",
      }),
      itemProperty("Take", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You hit a creature with Take (the obsidian blade): you and all other creatures within 5 feet of the target take half as much Necrotic damage",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "necrotic" })],
        range: specialRange("The creature hit"),
        charges: "1",
        noeffect: true,
      }),
    ].map(offMidiHitPath);
  }

  override get override(): IDDBOverrideData | null {
    if (this.stopDefaultActivity) return null;
    return itemUses(this, "10", [{ period: "day", type: "formula", formula: "1d6 + 4" }]);
  }

}
