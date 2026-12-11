import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, setItemCastDetails } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { limitedUses } from "../data/ActivityShapes";

/**
 * A Northlands Worldbook honey whose benefit lasts 1 hour and that lets the eater cast one spell
 * once during that hour. Eating it is a self-enchantment (see _ActiveConsumable), so the jar stays
 * at quantity 0 and its cast outlives the last honey; the rider effect carries the benefit.
 *
 * Riders cannot carry casts, so the cast keeps DDB's activity and spends the honey's own use. The
 * pool's maximum is 0, raised to 1 by the enchantment while the honey is active, and each Eat
 * restores the spent use: one cast per dose eaten, none before eating or after the hour.
 */
export default abstract class NorthlandsHoney extends DDBEnricherData {

  /** the rider effect's 16 character id */
  abstract get effectId(): string;

  /** what the honey grants for the hour, for the effect */
  abstract get benefit(): string;

  /** the rider effect's changes */
  abstract get benefitChanges(): IActiveEffectChangeData[];

  /** the cast spell's name, as DDB's cast activity carries it */
  abstract get spell(): string;

  /** how the honey's casting differs from the spell */
  get castDetails(): Parameters<typeof setItemCastDetails>[1][string] {
    return {};
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      name: "Eat",
      activationType: "bonus",
      duration: { value: "1", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return {
      ...ACTIVE_CONSUMABLE_OVERRIDE,
      retainUseSpent: true,
      // after spendOwnQuantity, which clears the uses
      data: { system: { uses: limitedUses({ max: "0", autoDestroy: false }) } },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const [benefit, enchantment] = activeConsumableEffects({
      name: this.data.name,
      drinkName: "Eat",
      endName: "End Honey",
      effectId: this.effectId,
      description: `For 1 hour: ${this.benefit} Once during the hour, you can cast ${this.spell} from the honey.`,
      activityRiders: [],
      riderEffect: { changes: this.benefitChanges },
    });
    // the cast's use exists only while the honey is active
    enchantment.changes = [...(enchantment.changes ?? []), DDBEnricherData.ChangeHelper.overrideChange("1", 90, "system.uses.max")];
    return [benefit, enchantment];
  }

  override async cleanup(): Promise<void> {
    const noScaling = { mode: "", formula: "" };
    for (const [id, activity] of Object.entries(this.data.system.activities ?? {}) as [string, I5eActivity][]) {
      if (activity.type === "enchant") {
        // a negative spend restores the cast's use; past 0 dnd5e clamps it rather than refusing
        const targets = activity.consumption?.targets ?? [];
        const index = targets.push({ type: "itemUses", target: "", value: "-1", scaling: noScaling }) - 1;
        foundry.utils.setProperty(activity, "consumption.targets", targets);
        // End Honey spends nothing: the enchantment's per-target zeroing ran before this target existed
        const key = `system.activities.${id}.consumption.targets.${index}.value`;
        for (const effect of (this.data.effects ?? []) as I5eEffectData[]) {
          const changes = effect.system?.changes;
          if (!changes?.some((change: IActiveEffectChangeData) => change.key === `system.activities.${id}.consumption.targets.0.value`)) continue;
          changes.push(DDBEnricherData.ChangeHelper.overrideChange("0", 90, key));
        }
      } else if (activity.type === "cast" && itemCastSpellName(activity) === this.spell) {
        activity.uses = { spent: 0, max: "", recovery: [] };
        foundry.utils.setProperty(activity, "consumption.targets", [{ type: "itemUses", target: "", value: "1", scaling: noScaling }]);
      }
    }
    setItemCastDetails(this.data, { [this.spell]: this.castDetails });
  }

}
