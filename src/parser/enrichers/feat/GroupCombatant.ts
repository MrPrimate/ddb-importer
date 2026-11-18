import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Group Combatant: bludgeoning, piercing and slashing damage from nonmagical attacks is
 * reduced by 2, as damage modification that magical damage bypasses. The minimum of 1 damage, the
 * optional flanking rule and the opportunity attack clause stay manual.
 */
export default class GroupCombatant extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Group Combatant",
        options: {
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("-2", 20, "system.traits.dm.amount.bludgeoning"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("-2", 20, "system.traits.dm.amount.piercing"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("-2", 20, "system.traits.dm.amount.slashing"),
          DDBEnricherData.ChangeHelper.unsignedAddChange("mgc", 20, "system.traits.dm.bypasses"),
        ],
      },
    ];
  }

}
