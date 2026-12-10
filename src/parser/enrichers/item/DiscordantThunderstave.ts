import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Discordant Thunderstave (The Griffon's Saddlebag: Book One): a +1 quarterstaff (DDB's bonus) with the
 * Finesse property. Rolling the maximum on its damage die rolls the die again for that much extra
 * thunder damage (Thunderous Echo, a d6 one-handed or a d8 two-handed, in place of DDB's restricted
 * attack).
 */
export default class DiscordantThunderstave extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      { name: "Thunderous Echo", denomination: 6, wield: "one-handed" },
      { name: "Thunderous Echo (Two-Handed)", denomination: 8, wield: "two-handed" },
    ].map(({ name, denomination, wield }) => offMidiHitPath(itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      condition: `When you hit with the staff ${wield} and roll the maximum on its damage die: roll the die again as extra Thunder damage`,
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination, type: "thunder" })],
      range: { value: null, units: "spec", special: "The target you hit" },
      noeffect: true,
      data: { duration: instantDuration() },
    })));
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = utils.addToProperties(system.properties ?? [], "fin");
      },
    };
  }

}
