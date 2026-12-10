import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { renameRestrictedAttacks } from "./_RestrictedAttacks";
import { durationPatch, instantDuration } from "../data/ActivityShapes";

/**
 * Twin Blades of Azzinoth (World of Warcraft), a pair of warglaives on one record: +3 (DDB's) and an
 * extra 2d8 psychic against a Fiend, so the Fiend attack keeps the weapon's damage, and that psychic
 * damage ignores Resistance and Immunity (a dnd5e damage rule scoped to that attack). Fel
 * Synchronization is DDB's DC 18 Wisdom save, made when both blades hit one creature in a turn; its
 * Stunned lasts until the end of the creature's next turn, not DDB's minute. Flames of Azzinoth is
 * DDB's Summon Fiend cast (Devil), thrown within 30 feet for 1 minute; the record's two uses are one
 * per blade, each back after 7 days by hand.
 */
export default class TwinBladesOfAzzinoth extends DDBEnricherData {

  static FIENDS = "Against Fiends";

  override get activity(): IDDBActivityData {
    return { additionalDamageIncludeBase: true };
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.ignoreDamageReductionEffect("Twin Blades of Azzinoth: Fel Damage", "psychic", {
      immunity: true,
      conditions: [this.selfIdentifierFilter, { k: "activity.name", o: "icontains", v: "Fiends" }],
    });
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Summon Fiend": {
        activation: { type: "action", value: 1, condition: "Throw one of the weapons to an unoccupied space on the ground you can see (choose the Devil option); when the fiend disappears, the weapon reappears in your hand" },
        range: { value: "30", units: "ft" },
        // shortened to 1 minute, still Concentration
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: true }),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        renameRestrictedAttacks(enricher.data, () => TwinBladesOfAzzinoth.FIENDS);
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type !== "save") continue;
          activity.name = "Fel Synchronization";
          activity.activation = {
            type: "special",
            value: null,
            condition: "Immediately after you hit the same creature with both weapons on a turn",
            override: true,
          } as I5eActivity["activation"];
          activity.range = { value: null, units: "spec", special: "The creature hit by both weapons", override: true } as I5eActivity["range"];
          foundry.utils.setProperty(activity, "target", {
            override: true,
            prompt: true,
            affects: { count: "1", type: "creature", choice: false, special: "" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          });
          activity.duration = instantDuration();
        }
        for (const effect of enricher.data.effects ?? []) {
          if (!(effect.statuses ?? []).includes("stunned")) continue;
          foundry.utils.setProperty(effect, "duration", { value: null, units: "seconds", expiry: "targetEnd" });
        }
      },
    };
  }

}
