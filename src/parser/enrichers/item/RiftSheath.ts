import utils from "../../../lib/Utils";
import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, feetRange, limitedUses, teleportPatch } from "../data/ActivityShapes";

type TRiftForm = "quarterstaff" | "shortsword";

/**
 * Rift Sheath (The Griffon's Saddlebag: Book Two): a staff that sheathes two shortswords, one record
 * per form and DDB's root (both). A bonus action, holding it in two hands, sheathes or unsheathes them.
 * - Quarterstaff: +1 and finesse (DDB's). Once per dawn a bonus action opens a spatial rift around you
 *   for as long as you concentrate, up to 1 minute: other creatures within 15 feet spend 2 feet of
 *   movement per foot (Spatial Rift).
 * - Shortswords: thrown (15/30 feet) and returning to your hand after the attack. After a ranged hit,
 *   your reaction teleports you within 5 feet of the target, with Advantage on your next attack roll
 *   against it before the end of your next turn (Rift Step); not again for 1 hour, one use of its own
 *   restored by hand.
 */
export default class RiftSheath extends WeaponProperties {

  get forms(): TRiftForm[] {
    if (this.recordName.includes("(Quarterstaff)")) return ["quarterstaff"];
    if (this.recordName.includes("(Shortsword)")) return ["shortsword"];
    return ["quarterstaff", "shortsword"];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const forms = this.forms;
    const activities: IDDBAdditionalActivity[] = [
      itemFeature("Sheathe or Unsheathe", {
        activationType: "bonus",
        condition: "While holding the staff with two hands: twist it to sheathe the two shortswords (the staff reappears between them) or unsheathe them (the sheath goes to an extradimensional space)",
      }),
    ];
    if (forms.includes("quarterstaff")) {
      activities.push(itemFeature("Spatial Rift", {
        activationType: "bonus",
        condition: "While holding the quarterstaff, speak its command word: for the duration, other creatures within 15 feet of you spend 2 feet of movement for every 1 foot they move",
        period: "dawn",
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
      }));
    }
    if (forms.includes("shortsword")) {
      const step = itemFeature("Rift Step", {
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activationType: "reaction",
        condition: "When you hit with a ranged attack using one of the swords: teleport to an unoccupied space you can see within 5 feet of the target (place it there, not just within 35 feet of you). You have Advantage on your next attack roll against it before the end of your next turn. Not again until 1 hour has passed: restore this use by hand",
        range: feetRange("35"),
      });
      // a one-hour recharge, a period dnd5e lacks: one use restored by hand
      foundry.utils.mergeObject(step.overrides as object, {
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "1" }),
          // anywhere within 5 feet of a target up to the 30-foot long range
          teleport: teleportPatch({ override: true, units: "ft", value: "35" }),
        },
      });
      activities.push(step);
    }
    return activities;
  }

  override get override(): IDDBOverrideData {
    return {
      // the quarterstaff's dawn use is its rift's own
      ...this.noItemUses,
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        if (enricher.data.type !== "weapon" || !this.forms.includes("shortsword") || this.forms.length > 1) return;
        const system = enricher.data.system as { properties?: string[]; range?: Record<string, unknown> };
        // the swords return after the throw, with a range DDB's record leaves at 5 feet
        system.properties = utils.addToProperties(system.properties ?? [], "ret");
        system.range = { ...(system.range ?? {}), value: 15, long: 30, units: "ft" };
      },
    };
  }

}
