import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Rogue's Mantle (The Book of Many Things): DDB's darkvision is kept. Move in Shadows, a bonus action
 * in dim light or darkness: teleport up to 30 feet to a space also in dim light or darkness, then
 * Advantage on your first melee attack before the end of the turn (a once effect). Willful Enmity:
 * antagonize (DC 15) once per dawn.
 */
export default class RoguesMantle extends DDBEnricherData {

  static SPELL = "Antagonize";

  static STEP = "Move in Shadows";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      name: RoguesMantle.STEP,
      activationType: "bonus",
      activationCondition: "While you are in dim light or darkness: to an unoccupied space you can see that is also in dim light or darkness; then Advantage on your first melee attack this turn",
      noConsumeTargets: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(RoguesMantle.SPELL) ? [] : [itemCast(RoguesMantle.SPELL, { perPeriod: "dawn", dc: 15 })];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Move in Shadows: Advantage",
      activityMatch: RoguesMantle.STEP,
      changes: [helper.ruleAdvantageChange("attack", { conditions: helper.MELEE_ATTACK_FILTER })],
      ac5eChanges: [helper.ac5eChange("once; mwak || msak", 20, "flags.automated-conditions-5e.attack.advantage")],
      daeSpecialDurations: ["1Attack:mwak", "1Attack:msak"],
      options: { transfer: false, expiry: "turnEnd", description: "Advantage on your first melee attack before the end of this turn. Without AC5e or midi-qol, remove this effect after the attack." },
    }];
  }

  /** Willful Enmity, built or shipped: once per dawn, DC 15. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [RoguesMantle.SPELL] });
    setItemCastDetails(this.data, { [RoguesMantle.SPELL]: { dc: 15 } });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
