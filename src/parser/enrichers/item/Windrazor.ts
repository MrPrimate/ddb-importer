import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, itemFeature, itemHeal, offMidiHitPath, setItemCastDetails, weaponStrike } from "./_ItemActivities";

/**
 * Windrazor (The Griffon's Saddlebag: Book One): a +2 Longsword with the Finesse property. 10 charges,
 * 1d6 + 4 back at dawn (DDB's), casting heroism for 1 charge or wind wall for 3 (DDB's casts) at save DC
 * 17 with a +5 spellcasting ability modifier: heroism's Temporary Hit Points are a flat 5 (Heroism:
 * Temporary Hit Points, as the cast spell would read the caster's own modifier).
 * - Air Rend: replacing an attack of the Attack action and spending 1 charge, a ranged attack against a
 *   target within 30 feet as if attacking with the sword.
 * - Sudden Storm: taking damage from a creature within 5 feet, a Reaction and 1 charge attack it with the
 *   sword; hit by a ranged attack roll, a Reaction and 1 charge reduce the damage by 1d10 + 5, destroying
 *   a nonmagical projectile reduced to 0 (Deflect the Projectile).
 */
export default class Windrazor extends WeaponProperties {

  static CASTS = [
    { spell: "Heroism", charges: 1, dc: 17 },
    { spell: "Wind Wall", charges: 3, dc: 17 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const airRend = weaponStrike("Air Rend", {
      parts: [],
      condition: "When you take the Attack action, replace one of your attacks: a special ranged attack against a target within 30 feet, as if attacking with the sword",
      requireMagic: true,
      charges: 1,
    });
    foundry.utils.setProperty(airRend, "overrides.data.attack.type", { value: "ranged", classification: "weapon" });
    foundry.utils.setProperty(airRend, "overrides.data.range", { value: "30", units: "ft", special: "", override: true });
    const suddenStorm = weaponStrike("Sudden Storm", {
      parts: [],
      condition: "You take damage from a creature within 5 feet of you while holding the sword: make a melee attack with it against that creature",
      requireMagic: true,
      charges: 1,
    });
    if (suddenStorm.build) suddenStorm.build.activationOverride = { ...suddenStorm.build.activationOverride, type: "reaction", value: 1 };
    return [
      airRend,
      suddenStorm,
      offMidiHitPath(itemFeature("Deflect the Projectile", {
        activationType: "reaction",
        charges: "1",
        condition: "A creature hits you with a ranged attack roll while you hold the sword: reduce the attack's total damage by the roll. At 0, a nonmagical projectile is destroyed",
        roll: { formula: "1d10 + 5", name: "Damage Reduced" },
      })),
      offMidiHitPath(itemHeal("Heroism: Temporary Hit Points", DDBEnricherData.basicDamagePart({ customFormula: "5", types: ["temphp"] }), {
        activationType: "special",
        condition: "Heroism cast from the sword: at the start of each of the target's turns while the spell lasts, it gains the sword's +5 modifier in Temporary Hit Points, in place of the spell's own roll",
        range: { value: null, units: "spec", special: "The heroism target" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      })),
      ...castFallbacks(Windrazor.CASTS).map(offMidiHitPath),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        system.properties = [...new Set([...(system.properties ?? []), "fin"])];
      },
    };
  }

  override async cleanup(): Promise<void> {
    const condition = "A +5 spellcasting ability modifier";
    setItemCastDetails(this.data, {
      Heroism: { dc: 17, activation: { type: "action", value: 1, condition: `${condition}: use Heroism: Temporary Hit Points in place of the spell's own` } },
      "Wind Wall": { dc: 17, activation: { type: "action", value: 1, condition } },
    });
    dropCastFallbacks(this, Windrazor.CASTS.map((cast) => cast.spell));
  }

}
