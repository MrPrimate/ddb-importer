import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Hammer of Chaos (Monsters of Drakkenheim), maul and warhammer: +3 (DDB's), the Thrown property
 * at 30/90 feet, and on a hit 2d8 extra damage of a type you choose from Acid, Cold, Fire,
 * Lightning, Poison or Thunder. DDB ships the extra dice as six restricted attacks, one per type;
 * they become one damage activity offering the six types, apart from the attack so an unattuned
 * wielder (who also loses the +3) is not offered them. A ranged hit that rolls
 * matching d8s ricochets to another target within 30 feet for a new attack, by hand.
 */
export default class HammerOfChaos extends DDBEnricherData {

  static TYPES = ["acid", "cold", "fire", "lightning", "poison", "thunder"];

  static CHAOS = "Chaos Damage";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.data.type !== "weapon") return [];
    return [
      itemProperty(HammerOfChaos.CHAOS, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, types: HammerOfChaos.TYPES })],
        condition: "When you hit with this weapon: 2d8 extra damage of the type you choose",
        range: { value: null, units: "spec", special: "The creature you hit" },
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (this.data.type !== "weapon") return null;
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { activities?: Record<string, I5eActivity> };
        const activities = system.activities ?? {};
        for (const [id, activity] of Object.entries(activities)) {
          if ((activity.name ?? "").startsWith("Restriction:")) delete activities[id];
        }
        foundry.utils.setProperty(enricher.data, "system.range.value", 30);
        foundry.utils.setProperty(enricher.data, "system.range.long", 90);
      },
    };
  }

}
