import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity } from "./_ItemActivities";
import { actionActivation, damagePatch, rangePatch } from "../data/ActivityShapes";

/**
 * Champion's Greatbow (The Griffon's Saddlebag: Book Two): Strength 13 to wield; a d10 damage die
 * (DDB's restriction attack) and a critical hit on a 19 or 20 with its ranged attacks. Once on each
 * of your turns it can fire a javelin or spear instead of an arrow: the bow's damage at half its
 * normal and long ranges, plus your Strength modifier in piercing damage on a hit.
 */
export default class ChampionsGreatbow extends WeaponProperties {

  get halfRange(): { value: string; long: string } {
    const definition = (this.ddbParser as DDBItem | undefined)?.ddbDefinition;
    const value = Math.floor((definition?.range || 150) / 2);
    const long = Math.floor((definition?.longRange || 600) / 2);
    return { value: `${value}`, long: `${long}` };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const range = this.halfRange;
    return [
      itemActivity("Fire a Javelin or Spear", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        noeffect: true,
        requireMagic: true,
        data: {
          damage: damagePatch({
            includeBase: true,
            parts: [DDBEnricherData.basicDamagePart({ customFormula: "@abilities.str.mod", types: ["piercing"] })],
          }),
          range: rangePatch({ value: range.value, units: "ft", special: `Long range ${range.long} feet`, override: true }),
        } as Partial<I5eActivity>,
      }, {
        generateAttack: true,
        generateRange: false,
        generateTarget: false,
        activationOverride: actionActivation("Once on each of your turns, a ranged attack firing a javelin or spear instead of an arrow, at half the bow's normal and long ranges; a hit adds your Strength modifier as piercing damage. Don't spend an arrow: clear the Ammunition field in the roll dialog (it is remembered for this attack)"),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.denomination", 10);
        // dnd5e reads a weapon's critical range from its attack activities, not the item
        const activities = (enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
        for (const activity of Object.values(activities)) {
          if (activity.type === "attack") foundry.utils.setProperty(activity, "attack.critical.threshold", 19);
        }
      },
    };
  }

}
