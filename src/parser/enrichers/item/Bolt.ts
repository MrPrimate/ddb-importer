import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Bolt (The Griffon's Saddlebag: Book One): a +1 heavy crossbow (DDB's bonus) firing lightning, so
 * its own damage becomes 1d12 lightning (DDB added the 1d12 beside the 1d10 piercing instead) and it
 * loses the Ammunition property, as it needs no ammunition.
 * Advantage against a metal target or one in metal armor is text. Lightning Rod (in place of DDB's
 * restricted attack): 1d6 lightning to you per 10 lightning damage a creature within 10 feet takes,
 * consumption scaling with nothing to spend counting the tens.
 */
export default class Bolt extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const rod = itemProperty("Lightning Rod", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "lightning", scalingMode: "whole", scalingNumber: 1 })],
      condition: "Another creature within 10 feet of you takes Lightning damage while you hold the crossbow: set the scaling to each full 10 Lightning damage it took",
      selfTarget: true,
      data: { duration: instantDuration() },
    });
    // blank: no cap on the tens, however much damage the creature took
    foundry.utils.setProperty(rod, "overrides.addConsumptionScalingMax", "");
    // it follows other creatures' damage, never a hit of the crossbow
    foundry.utils.setProperty(rod, "overrides.data.midiProperties", { otherActivityCompatible: false });
    return [rod];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          damage: { base: { number: 1, denomination: 12, bonus: "", types: ["lightning"] } },
        },
      },
      // the parser puts the lightning die on the attack as well, beside the replaced base die
      func: ({ enricher }) => {
        // it fires lightning instead of ammunition, so attacks must not pick and spend real bolts
        const system = enricher.data.system as { properties?: string[]; ammunition?: { type?: string } };
        system.properties = (system.properties ?? []).filter((property) => property !== "amm");
        if (system.ammunition) system.ammunition.type = "";
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities) as I5eAttackActivity[]) {
          if (activity.type !== "attack" || !activity.damage?.parts?.length) continue;
          activity.damage.parts = activity.damage.parts.filter((part) => !(part.denomination === 12 && part.types?.includes("lightning")));
        }
      },
    };
  }

}
