import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemCheck, itemFeature } from "./_ItemActivities";
import { attackPatch, consumptionPatch, damagePatch, instantDuration, permanentDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Razortooth weapons (Dr Dhrolin's Dictionary of Dinosaurs), every record and DDB's "Razortooth
 * Sword" root. A creature hit gains levels of Bleed Effect by rarity (Uncommon 1, Rare 2, Very Rare
 * 3, Legendary 4; the root reads as Uncommon), and the weapon's +N (levels - 1) adds to attack rolls
 * only, so it is the attack's own bonus: DDB's records carry no magical bonus. With midi-qol, each
 * hit adds a DAE count stack to the Bleed effect and its OverTime deals the levels times the stacks
 * as Slashing damage at the start of the bearer's turn. Without it dnd5e refreshes the one effect on
 * a repeat hit rather than stacking it, so Bleed Damage deals the bearer's total levels, picked as
 * its scaling. Treat Bleeding is the Medicine check that removes them all.
 */
export default class RazortoothWeapon extends WeaponProperties {

  static BLEED = "Bleed";

  static LEVELS: Record<string, number> = { "uncommon": 1, "rare": 2, "very rare": 3, "legendary": 4 };

  /** Bleed Effect levels a hit inflicts, from the record's rarity suffix. */
  get levels(): number {
    const rarity = (/\((Uncommon|Rare|Very Rare|Legendary)\)\s*$/i).exec(this.recordName)?.[1].toLowerCase();
    return rarity ? RazortoothWeapon.LEVELS[rarity] : 1;
  }

  override get activity(): IDDBActivityData {
    const bonus = this.levels - 1;
    return {
      noeffect: true,
      ...(bonus > 0 ? { data: { attack: attackPatch({ bonus: `${bonus}` }) } as Partial<I5eActivity> } : {}),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(RazortoothWeapon.BLEED, {
        condition: `A creature hit by an attack with this weapon gains ${this.levels === 1 ? "one level" : `${this.levels} levels`} of Bleed Effect`,
        targetCreature: true,
        rangeSpecial: "The creature hit",
        duration: permanentDuration(),
        effects: true,
      }),
      itemActivity("Bleed Damage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "Without midi-qol: the start of a bleeding creature's turn in combat (every minute outside combat, unless resting); pick its total Bleed Effect levels as the scaling",
        overrideActivation: true,
        data: {
          damage: damagePatch({
            includeBase: false,
            parts: [DDBEnricherData.basicDamagePart({ customFormula: "@scaling", types: ["slashing"], scalingMode: "none" })],
          }),
          consumption: consumptionPatch({ targets: [], scaling: "30" }),
          duration: instantDuration(),
          range: specialRange("The bleeding creature"),
          target: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
            override: true,
          }),
        } as Partial<I5eActivity>,
      }),
      itemCheck("Treat Bleeding", {
        ability: "wis",
        skill: "med",
        dc: "",
        condition: "Removes all Bleed Effect levels on a success. DC 6 + the creature's Bleed Effect levels, to a maximum of 15",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      // no trailing "(n)": DAE's count stacking appends the stack count that way
      name: `Bleed Effect: ${this.levels === 1 ? "1 Level" : `${this.levels} Levels`}`,
      activityMatch: RazortoothWeapon.BLEED,
      // each hit adds levels; dnd5e's own application refreshes the effect instead of stacking it
      daeStackable: "count",
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: `${this.levels === 1 ? "One level" : `${this.levels} levels`} of Bleed Effect per hit (each hit a stack when midi-qol applies it; dnd5e's own chat card refreshes the effect instead, so raise the stack count by hand): 1 Slashing damage per level at the start of its turn in combat, or every minute outside combat unless taking a Short or Long Rest. One level is removed per Hit Point of healing received; all are removed by a Short or Long Rest, being restored to full health, or a successful Medicine check (DC 6 + levels, maximum 15).`,
      },
      midiChanges: [{
        key: "flags.midi-qol.OverTime",
        type: "override",
        value: `turn=start,label=Bleed Effect,damageRoll=${this.levels} * @stackCount,damageType=slashing,killAnim=true`,
        priority: 20,
      }],
    }];
  }

}
