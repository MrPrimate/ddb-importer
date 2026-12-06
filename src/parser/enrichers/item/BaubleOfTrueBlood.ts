import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Bauble of True Blood (World of Warcraft: Icecrown Citadel): 9 charges, 1d6 at dawn (DDB's). Cure
 * Wounds is cast at the level of the charges spent, so DDB's one-charge cast scales by charge up to
 * level 9. Replenish spends Hit Point Dice when you finish a Short or Long Rest, each restoring a
 * charge (a negative charge cost scaling with the dice, up to the charges spent). It is a short rest
 * activity with a long rest forward, so it shows on both rest cards.
 */
export default class BaubleOfTrueBlood extends DDBEnricherData {

  static REPLENISH = "Replenish";

  // the primary activity's generated id, which the long rest forward targets
  static REPLENISH_ID = "utilityBauOfTrBl";

  static CONDITION = "When you finish a Short or Long Rest: expend Hit Point Dice, each restoring 1 charge (scale for more dice)";

  // a forward spends its own consumption, so the long rest copy carries the same dice and charges
  static get replenishConsumption(): I5eActivity["consumption"] {
    return {
      spellSlot: false,
      // no Hit Point Die with every charge left (a scaling maximum of 0 hides the scaling input, and the
      // charge refund clamps at full); a scaling formula, as dnd5e's default steps only numeric and
      // dice terms
      targets: [
        { type: "hitDice", target: "smallest", value: "min(1, @item.uses.spent)", scaling: { mode: "amount", formula: "1" } },
        { type: "itemUses", target: "", value: "-1", scaling: { mode: "amount", formula: "" } },
      ],
      // no more dice than there are charges to restore
      scaling: { allowed: true, max: "@item.uses.spent" },
    } as I5eActivity["consumption"];
  }

  override get activity(): IDDBActivityData {
    return {
      name: BaubleOfTrueBlood.REPLENISH,
      activationType: "shortRest",
      activationCondition: BaubleOfTrueBlood.CONDITION,
      overrideActivation: true,
      targetType: "self",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        consumption: BaubleOfTrueBlood.replenishConsumption,
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const forward = DDBEnricherData.longRestForward({
      targetId: BaubleOfTrueBlood.REPLENISH_ID,
      name: BaubleOfTrueBlood.REPLENISH,
      condition: BaubleOfTrueBlood.CONDITION,
    });
    const { noConsumeTargets: _noConsumeTargets, ...overrides } = forward.overrides ?? {};
    return [{
      ...forward,
      overrides: { ...overrides, data: { ...overrides.data, consumption: BaubleOfTrueBlood.replenishConsumption } },
    }];
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || !(activity.name ?? "").startsWith("Cure Wounds")) continue;
      foundry.utils.setProperty(activity, "consumption", {
        spellSlot: false,
        targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "amount", formula: "" } }],
        // a linked spell's highest level is its own level plus this maximum, less one: up to 9, and
        // no more than the charges left (DDBItem.itemSpellChargeScalingMax's form)
        scaling: { allowed: true, max: "min(@item.uses.value,9)" },
      });
    }
  }

}
