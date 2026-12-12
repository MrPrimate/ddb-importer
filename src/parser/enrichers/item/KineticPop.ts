import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Kinetic Pop (Obojima: Tales from the Tall Grass): poured over a nonmagical weapon, it doubles the
 * damage rolled by the weapon's damage dice the next time it hits a creature, within 1 hour. Pour is
 * an enchantment of a nonmagical weapon that swaps its damage part for a custom `2 * (XdY)` formula,
 * so the rolled dice total is doubled (not the dice count) and dnd5e still adds the ability
 * modifier and magic bonus after it. Removing it after that hit is by hand, or DAE's `1Hit` with
 * midi-qol (the parse targeted a touched creature).
 *
 * Foundry 14 resolves `@{...}` references in a change value against the enchanted item's roll data
 * when the change applies, so the formula carries that weapon's own dice. The braces matter: a bare
 * `@item.damage.base.number` would swallow the `d` that follows it.
 */
export default class KineticPop extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT,
      name: "Pour",
      activationCondition: "Over a nonmagical weapon; the enchantment ends once the weapon hits a creature: remove it after that hit",
      allowMagical: false,
      overrideTarget: true,
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "",
          count: "",
          choice: false,
          special: "nonmagical weapon",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        restrictions: weaponRestrictions(),
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  /**
   * The changes doubling one damage part's rolled dice. A custom formula drops the part's flat
   * `bonus`, so a part with one gets it added back by a second formula gated on it. A part with no
   * dice of its own is left alone (a blowgun has nothing to double).
   *
   * The references are parenthesised because dnd5e appends die modifiers (Great Weapon Fighting's
   * `r<3`) to the first die term it finds before roll data is resolved, and its pattern only
   * recognises a die whose count and faces are digits or brackets.
   */
  static doubledDiceChanges(part: "base" | "versatile"): IActiveEffectChangeData[] {
    const path = `item.damage.${part}`;
    const hasDice: IEffectChangeFilter = { k: `${path}.number`, o: "gte", v: 1 };
    const doubled = `2 * ((@{${path}.number})d(@{${path}.denomination}))`;
    const gate = (bonus: boolean) => DDBEnricherData.ChangeHelper.conditions({
      o: "AND",
      v: [hasDice, { k: `${path}.bonus`, o: "empty", v: !bonus }],
    });
    return [
      {
        ...DDBEnricherData.ChangeHelper.overrideChange("true", 20, `system.damage.${part}.custom.enabled`),
        conditions: DDBEnricherData.ChangeHelper.conditions(hasDice),
      },
      {
        ...DDBEnricherData.ChangeHelper.overrideChange(doubled, 20, `system.damage.${part}.custom.formula`),
        conditions: gate(false),
      },
      {
        ...DDBEnricherData.ChangeHelper.overrideChange(`${doubled} + @{${path}.bonus}`, 20, `system.damage.${part}.custom.formula`),
        conditions: gate(true),
      },
    ];
  }

  /**
   * An empty versatile part rolls the base dice one die size up (dnd5e's stepped denomination),
   * without the base bonus. DDB weapons always carry their own versatile dice; this covers weapons
   * from other sources.
   */
  static get emptyVersatileChanges(): IActiveEffectChangeData[] {
    const conditions = DDBEnricherData.ChangeHelper.conditions({
      o: "AND",
      v: [
        { k: "item.damage.base.number", o: "gte", v: 1 },
        { o: "NOT", v: { k: "item.damage.versatile.number", o: "gte", v: 1 } },
      ],
    });
    return [
      {
        ...DDBEnricherData.ChangeHelper.overrideChange("true", 20, "system.damage.versatile.custom.enabled"),
        conditions,
      },
      {
        ...DDBEnricherData.ChangeHelper.overrideChange(
          "2 * ((@{item.damage.base.number})d(@{item.damage.base.denomination} + 2))", 20, "system.damage.versatile.custom.formula",
        ),
        conditions,
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        name: "Kinetic Pop",
        daeSpecialDurations: ["1Hit"],
        changes: [
          ...KineticPop.doubledDiceChanges("base"),
          ...KineticPop.doubledDiceChanges("versatile"),
          ...KineticPop.emptyVersatileChanges,
        ],
        options: {
          description: "The damage rolled by the weapon's damage dice is doubled the next time it hits a creature, then the energy is spent: remove this enchantment after that hit.",
        },
      },
    ];
  }

}
