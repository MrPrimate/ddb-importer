import SystemHelpers from "../../../lib/SystemHelpers";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heavy Armor Master: while you wear heavy armor, bludgeoning, piercing and slashing damage you take
 * is reduced (2014: by 3, from nonmagical weapons only; 2024: by your Proficiency Bonus). On dnd5e
 * 6.1.0+ an effect-level condition on the equipped armor's type suppresses the reduction out of
 * heavy armor. Earlier releases gather the equipped armor only after effects apply (#7705), so the
 * condition would never match and would remove the reduction in heavy armor too; there the effect
 * stays ungated, as before. The 2014 "nonmagical" clause is dnd5e's `dm.bypasses`, which is
 * actor-wide: any other flat damage reduction on the character also stops applying to magical
 * weapons.
 */
export default class HeavyArmorMaster extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    const dmgResistance = this.is2014
      ? "-3"
      : "-@prof";
    const changes = [
      DDBEnricherData.ChangeHelper.unsignedAddChange(dmgResistance, 20, "system.traits.dm.amount.bludgeoning"),
      DDBEnricherData.ChangeHelper.unsignedAddChange(dmgResistance, 20, "system.traits.dm.amount.slashing"),
      DDBEnricherData.ChangeHelper.unsignedAddChange(dmgResistance, 20, "system.traits.dm.amount.piercing"),
    ];
    if (this.is2014) {
      changes.push(
        DDBEnricherData.ChangeHelper.unsignedAddChange("mgc", 20, "system.traits.dm.bypasses"),
      );
    }
    const effects = [
      {
        options: {
          transfer: true,
          description: this.is2014
            ? "Bludgeoning, Piercing and Slashing damage from nonmagical weapons is reduced by 3 while you wear Heavy armor."
            : "Bludgeoning, Piercing and Slashing damage is reduced by your Proficiency Bonus while you wear Heavy armor.",
        },
        changes,
        data: SystemHelpers.dnd5eAtLeast("6.1.0")
          ? {
            system: {
              conditions: DDBEnricherData.ChangeHelper.conditions({
                k: "attributes.ac.equippedArmor.system.type.value",
                o: "exact",
                v: "heavy",
              }),
            },
          }
          : {},
      },
    ];
    return effects;
  }

}
