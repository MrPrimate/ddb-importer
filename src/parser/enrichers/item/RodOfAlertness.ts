import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemSpentCount, setItemCastUses, setItemSpellListAtWill } from "./_ItemActivities";
import { actionActivation, durationPatch, limitedUses, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Protective Aura: the planted rod lights a 60-foot radius for 10 minutes, giving the wielder and
 * allies in its bright light +1 to AC and saving throws, once per dawn. The spells arrive as cast
 * activities from DDB's item spells or the description, and the Alertness advantage from DDB's
 * modifiers.
 */
export default class RodOfAlertness extends DDBEnricherData {

  static SPELLS = ["Detect Evil and Good", "Detect Magic", "Detect Poison and Disease", "See Invisibility"];

  // some records give the rod itself the once-per-dawn use, which is the aura's; the parser's
  // plain "Use" activity for it would otherwise sit beside the aura
  get #itemCarriesUse(): boolean {
    return Boolean((this.ddbParser as DDBItem).ddbItem?.limitedUse);
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const ownUse: Partial<IDDBActivityBuild> = this.#itemCarriesUse
      ? { generateConsumption: false }
      : {
        generateUses: true,
        usesOverride: limitedUses({ max: "1", period: "dawn" }),
        generateConsumption: true,
        consumptionOverride: {
          targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
          scaling: { allowed: false, max: "" },
        },
      };
    return [
      {
        init: { name: "Protective Aura", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        overrides: this.#itemCarriesUse ? { addItemConsume: true } : {},
        build: {
          generateActivation: true,
          activationOverride: actionActivation(),
          generateDuration: true,
          durationOverride: durationPatch({ units: "minute", value: "10" }),
          generateRange: true,
          rangeOverride: rangePatch({ units: "self" }),
          generateTarget: true,
          targetOverride: targetPatch({
            type: "ally",
            choice: false,
            template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "60", units: "ft" }),
          }),
          ...ownUse,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Protective Aura",
        activityMatch: "Protective Aura",
        options: {
          transfer: false,
          durationSeconds: 600,
          description: "While in the rod's bright light; you can sense the location of any Invisible creature also in it.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("1", 20, "system.attributes.ac.bonus"),
          DDBEnricherData.ChangeHelper.addChange("1", 20, "system.rolls.ability.save.bonus"),
        ],
      },
    ];
  }

  /**
   * The spells are cast at will. The aura's "can't be used again until the next dawn" makes the
   * item parse read every cast as once per dawn, and DDB gives the spells a once-per-dawn use.
   */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: RodOfAlertness.SPELLS });
    setItemSpellListAtWill(this, RodOfAlertness.SPELLS);
    // the parse moves the rod's own use onto the aura as a fresh one; DDB's count is the aura's
    const aura = Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})
      .find((activity) => activity.name === "Protective Aura");
    if (this.#itemCarriesUse && aura?.uses?.max === "1") aura.uses.spent = Math.min(itemSpentCount(this), 1);
  }

  override get override(): IDDBOverrideData {
    return {
      // the aura's once-per-dawn use lives on the activity when the rod carries none
      retainActivityUseSpent: true,
    };
  }

}
