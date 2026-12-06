import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemText } from "./_ItemActivities";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";

/**
 * Ashbringer (World of Warcraft: Icecrown Citadel), the family record and its True State and
 * Corrupted records: +3 and an extra 1d10 fire on a hit (DDB's), or an extra 3d10 fire against
 * Undead in place of the 1d10, so the Undead attack keeps the weapon's damage. Reducing a creature
 * to 0 Hit Points triggers the state's benefit: Wake of Ashes (True State, DDB's save, retimed) or
 * Steal Life (Corrupted State, 20 Temporary Hit Points). The family record names both.
 */
export default class Ashbringer extends DDBEnricherData {

  static WAKE = "Wake of Ashes";

  // the parsed saves stay beside the added activities
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return { additionalDamageIncludeBase: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!(/Steal Life/).test(itemText(this))) return [];
    return [
      itemHeal("Steal Life", DDBEnricherData.basicDamagePart({ bonus: "20", types: ["temphp"] }), {
        condition: "Whenever you use Ashbringer to reduce a creature to 0 Hit Points (Corrupted State)",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        renameRestrictedAttacks(enricher.data, () => "Against Undead");
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = Ashbringer.WAKE;
          activity.activation = {
            type: "special",
            value: null,
            condition: "Whenever you use Ashbringer to reduce a creature to 0 Hit Points, you can make its corpse explode into a cloud of smoldering ash (True State)",
            override: true,
          } as I5eActivity["activation"];
          activity.range = { value: null, units: "spec", special: "The creature reduced to 0 Hit Points", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "target", {
            override: true,
            prompt: true,
            affects: { count: "", type: "creature", choice: true, special: "Each creature of your choice in a 10-foot Emanation originating from the target" },
            template: { count: "", contiguous: false, type: "radius", size: "10", width: "", height: "", units: "ft" },
          });
          activity.duration = { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"];
        }
      },
    };
  }

}
