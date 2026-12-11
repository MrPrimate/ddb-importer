import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemCast, itemProperty, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { activityTemplate, limitedUses, selfRange } from "../data/ActivityShapes";

/**
 * The Bloody End: from the awakened stage, reducing a creature to 0 hit points frightens each
 * creature of your choice within 15 feet on a failed Wisdom save (once per dawn), and a reaction
 * answers a melee hit with psychic damage. Exalted raises the DC to 17 and the damage to 2d6. Its
 * spells (charm person, dominate person and fear, and from exalted dominate monster) are each cast
 * once per dawn, at DC 13, 15 once awakened and 17 once exalted.
 */
export default class TheBloodyEnd extends WeaponProperties {

  static DREAD = "Dread Presence";

  static SPELLS = ["Charm Person", "Dominate Person", "Fear"];

  static EXALTED_SPELL = "Dominate Monster";

  get dc(): number {
    return [13, 15, 17][Math.min(this.stage, 2)];
  }

  get spells(): string[] {
    return this.stage >= 2 ? [...TheBloodyEnd.SPELLS, TheBloodyEnd.EXALTED_SPELL] : TheBloodyEnd.SPELLS;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the exalted spell is only added in prose ("Add dominate monster to the list of spells"), which
    // the description read does not take as a cast
    const exaltedCast = this.stage >= 2 && !shippedItemSpellNames(this).includes(TheBloodyEnd.EXALTED_SPELL)
      ? [itemCast(TheBloodyEnd.EXALTED_SPELL, { dc: this.dc, perPeriod: "dawn" })]
      : [];
    if (this.stage < 1) return exaltedCast;
    const exalted = this.stage >= 2;
    return [
      ...exaltedCast,
      itemProperty(TheBloodyEnd.DREAD, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], dc: exalted ? "17" : "15" },
        condition: "You reduce a creature to 0 hit points with an attack using The Bloody End: each creature of your choice within 15 feet",
        template: activityTemplate({ type: "radius", size: "15" }),
        range: selfRange(),
        uses: limitedUses({ max: "1", period: "dawn" }),
      }),
      itemProperty("Bloody Retort", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: exalted ? 2 : 1, denomination: 6, types: ["psychic"] })],
        activationType: "reaction",
        condition: "A creature hits you with a melee attack",
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stage < 1) return [];
    return [{ name: "Dread Presence", activityMatch: TheBloodyEnd.DREAD, statuses: ["Frightened"], options: { transfer: false, expiry: "sourceEnd" } }];
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: this.spells, period: "dawn" });
    setItemCastDetails(this.data, Object.fromEntries(this.spells.map((spell) => [spell, { dc: this.dc }])));
  }

  // each spell has its own once-per-dawn use; DDB's shipped spells arrive as a pooled item use
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, ...this.noItemUses };
  }

}
