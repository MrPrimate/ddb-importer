import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import WeaponProperties from "./_WeaponProperties";
import { riders, toggleOffChanges } from "../data/SelfEnchant";
import { dropAutoChanges, itemActivity, itemActivityId, itemHeal, itemUses, weaponDamageBonus } from "./_ItemActivities";
import { activityDuration, durationPatch } from "../data/ActivityShapes";

/**
 * Wyrmshide Bow (The Griffon's Saddlebag: Book Two), the root and one record per dragon color: a
 * bonus action and the command word form a draconic cowl, once per dawn (the text's use; it also
 * comes back when the bow slays a Large or larger dragon, by hand). The cowl (Draconic Cowl, a self
 * enchantment of the bow) adds 1d8 damage of the color's energy to the bow's hits and gives the
 * wielder resistance to that energy (a rider effect); its 25 temporary hit points are a rider
 * activity, and the cowl lasts until they are gone. DDB's always-on resistance and restricted
 * attacks are replaced. The root, with no color, offers one enchantment per energy type. The extra
 * damage ignoring a dragon's resistance or immunity is text.
 */
export default class WyrmshideBow extends WeaponProperties {

  static COWL = "Draconic Cowl";

  static COLORS: Record<string, string> = {
    Black: "acid",
    Blue: "lightning",
    Brass: "fire",
    Bronze: "lightning",
    Copper: "acid",
    Gold: "fire",
    Green: "poison",
    Red: "fire",
    Silver: "cold",
    White: "cold",
  };

  /** The color's energy, or every energy a color can give for the root record. */
  get energies(): string[] {
    const color = (/\((\w+)\)\s*$/).exec(this.recordName)?.[1];
    const energy = color ? WyrmshideBow.COLORS[color] : undefined;
    return energy ? [energy] : [...new Set(Object.values(WyrmshideBow.COLORS))].sort();
  }

  /** The cowl's temporary hit points, a rider activity of every cowl profile. */
  get cowlHitPoints(): IDDBAdditionalActivity {
    const heal = itemHeal("Cowl Temporary Hit Points", DDBEnricherData.basicDamagePart({ bonus: "25", types: ["temphp"] }), {
      condition: "When the cowl forms: 25 temporary hit points, which last for 1 minute",
      selfTarget: true,
      uses: { max: "1", period: "dawn" },
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    });
    // once per cowl: each cowl adds a fresh rider copy, so its one use never comes back
    foundry.utils.setProperty(heal, "overrides.data.uses.recovery", []);
    return heal;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const activities = [
      itemActivity(WyrmshideBow.COWL, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noConsumeTargets: false,
        addItemConsume: true,
        noeffect: false,
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: durationPatch({ units: "spec", value: "", special: "Until you lose all the cowl's temporary hit points" }),
        },
      }, {
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "Holding the bow, speak its command word: a cowl of the dragon's elemental energy forms around you. Use Cowl Temporary Hit Points too. When they are gone, use the activity again, choosing the same energy, to end the cowl",
        },
      }),
      this.cowlHitPoints,
    ];
    // neither follows a bow hit; midi would otherwise grant the temporary hit points on each one
    for (const activity of activities) {
      foundry.utils.setProperty(activity, "overrides.data.midiProperties", { otherActivityCompatible: false });
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return this.energies.flatMap((energy) => {
      const label = utils.capitalize(energy);
      const name = this.energies.length > 1 ? `Wyrmshide Bow: ${WyrmshideBow.COWL} (${label})` : `Wyrmshide Bow: ${WyrmshideBow.COWL}`;
      const riderId = utils.namedIDStub(`${name} Resistance`, { prefix: "ddb" });
      const description = `A cowl of ${energy} energy: the bow deals an extra 1d8 ${energy} damage on a hit (ignoring a dragon's resistance or immunity to it), and you have resistance to ${energy} damage, until you lose the cowl's temporary hit points.`;
      return [
        {
          type: "enchant" as const,
          name,
          activityMatch: WyrmshideBow.COWL,
          changes: [
            weaponDamageBonus(this, `1d8[${energy}]`),
            ...toggleOffChanges("End Draconic Cowl"),
          ],
          options: { transfer: false, durationSeconds: null, expiry: null, description },
          data: {
            flags: {
              ddbimporter: {
                effectIdLevel: { min: null, max: null },
                ...riders({ activities: [itemActivityId("Cowl Temporary Hit Points")], effects: [riderId] }),
              },
            },
          },
        },
        {
          name: `${name}: Resistance`,
          changes: [helper.damageResistanceChange(energy)],
          options: { transfer: true, durationSeconds: null, expiry: null, description },
          data: { _id: riderId },
        },
      ];
    });
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      // DDB grants the cowl's resistance (every energy on the root) all the time
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.traits.dr.value"]);
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) =>
          effect.name !== enricher.data.name || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined)?.length ?? 0) > 0);
      },
    };
  }

}
