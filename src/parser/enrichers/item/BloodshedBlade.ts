import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses, weaponDamageBonus, weaponDamageEnchantment, weaponRange } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Bloodshed Blade (Bigby Presents: Glory of the Giants), the five swords (the hint; DDB's
 * ammunition-typed root is left as parsed): your Constitution modifier (minimum +1) is added to its
 * damage rolls, a rule bonus on the sword's own enchantment. Invoking the rune, once per dawn when
 * you target a creature with it (before or after the d20): spend one Hit Die (the largest, as dnd5e
 * cannot ask) and add the roll to the attack roll; if that attack hits, spend any number of Hit Dice
 * and add their roll to the damage (Bloodthirsty Damage).
 * The once-per-dawn invocation spends the item's use, kept spent across a re-import.
 */
export default class BloodshedBlade extends DDBEnricherData {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    const hitDie = (scaling: boolean): I5eConsumptionTarget => ({
      type: "hitDice",
      target: "largest",
      value: "1",
      scaling: { mode: scaling ? "amount" : "", formula: "" },
    } as I5eConsumptionTarget);
    const types = (this.data.system as { damage?: { base?: { types?: string[] } } }).damage?.base?.types ?? [];
    return [
      itemActivity("Invoke the Rune", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "You target a creature with an attack using this sword (before or after rolling the d20): add the roll to the attack roll",
        noConsumeTargets: false,
        addItemConsume: true,
        additionalConsumptionTargets: [hitDie(false)],
        data: {
          roll: activityRoll({ formula: "@consumed.hd", name: "Add to the Attack Roll" }),
        },
      }),
      itemActivity("Bloodthirsty Damage", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "The attack you invoked the rune for hits: spend any number of Hit Dice and add their roll to its damage",
        noConsumeTargets: true,
        additionalConsumptionTargets: [hitDie(true)],
        addConsumptionScalingMax: "",
        targetType: "creature",
        targetCount: "1",
        data: {
          range: { ...weaponRange(this), special: "", override: true },
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd", types })] },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    return [weaponDamageEnchantment("Blood Rune", [weaponDamageBonus(this, "max(@abilities.con.mod, 1)")], {
      description: "Add your Constitution modifier (minimum +1) to the sword's damage rolls.",
    })];
  }

  override get override(): IDDBOverrideData | null {
    return this.isWeapon ? itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]) : null;
  }

}
