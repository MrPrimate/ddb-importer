import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Stonebane weapons (Frontiers of Eberron: Quickstone), every weapon record and DDB's "Stonebane
 * Weapon" root. Byeshk Strike is the extra 1d6 of the weapon's damage type on a hit against an
 * Aberration (the root offers Bludgeoning, Piercing or Slashing), which then can't regain Hit Points
 * until the start of your next turn. Ignoring Resistance to Bludgeoning, Piercing and Slashing
 * against creatures of stone, with stone-like natural armour, or Petrified is a disabled transfer
 * effect to enable for such a target (dnd5e 6.1 damage rules filter only on the attacker), limited
 * to this weapon's own damage. The weapons are "not inherently magical", so DDB's Magical property
 * is removed: it would wrongly overcome resistance to nonmagical attacks.
 */
export default class StonebaneWeapon extends WeaponProperties {

  static STRIKE = "Byeshk Strike";

  get damageTypes(): string[] {
    const types = (this.data.system as { damage?: { base?: { types?: Iterable<string> } } } | undefined)?.damage?.base?.types;
    const list = Array.from(types ?? []);
    return list.length > 0 ? list : ["bludgeoning", "piercing", "slashing"];
  }

  override get override(): IDDBOverrideData {
    const properties = Array.from((this.data.system as { properties?: Iterable<string> } | undefined)?.properties ?? []);
    return { data: { system: { properties: properties.filter((property) => property !== "mgc") } } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(StonebaneWeapon.STRIKE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: this.damageTypes })],
        condition: "You hit an Aberration with this weapon",
        range: { value: null, units: "spec", special: "The Aberration hit" },
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    // dnd5e 6.0 has no damage rules, so the stone toggle would be an empty effect there
    const stoneChanges = DDBEnricherData.ChangeHelper.ignoreResistanceChanges(
      ["bludgeoning", "piercing", "slashing"],
      { conditions: this.selfIdentifierFilter },
    );
    return [
      {
        name: "Byeshk: No Healing",
        activityMatch: StonebaneWeapon.STRIKE,
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Can't regain Hit Points until the start of the wielder's next turn.",
        },
      },
      ...(stoneChanges.length > 0
        ? [{
          name: "Stonebane: Against Stone",
          options: {
            transfer: true,
            disabled: true,
            durationSeconds: null,
            expiry: null,
            description: "This weapon ignores Resistance to Bludgeoning, Piercing and Slashing damage against creatures made of stone, creatures with stone-like natural armor (such as Gargoyles) and Petrified creatures. Enable this effect while attacking such a creature.",
          },
          changes: stoneChanges,
        }]
        : []),
    ];
  }

}
