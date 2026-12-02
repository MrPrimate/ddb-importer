import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCheck, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Harp of Gilded Plenty (Bigby Presents: Glory of the Giants), a sentient artifact: attuning takes a
 * DC 15 Charisma (Performance) or DC 20 Charisma (Persuasion) check (two checks; a failure bars
 * another try until the next dawn). Stalwart Song: a 9 or lower on the d20 of a Charisma check
 * counts as 10 (a minimum roll on Charisma checks, which skill checks share). Feast of Plenty:
 * heroes' feast, then not again until 1d10 + 10 days have passed (its own use, restored by hand).
 * Soothing Melody: calm emotions (DC 19, concentration up to 1 hour), 5 uses regained at dawn (the
 * item's uses, kept spent across a re-import).
 */
export default class HarpOfGildedPlenty extends DDBEnricherData {

  static FEAST = "Heroes' Feast";

  static CALM = "Calm Emotions";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const attune = "When you attempt to attune to the harp; on a failure you can't try again until the next dawn";
    // made before attuning, so not hidden on an unattuned harp as its magic is
    const unattuned = (check: IDDBAdditionalActivity): IDDBAdditionalActivity => ({
      ...check,
      overrides: { ...check.overrides, data: { ...check.overrides?.data, visibility: { requireMagic: false } as I5eActivity["visibility"] } },
    });
    return [
      unattuned(itemCheck("Attune: Performance", { ability: "cha", skill: "prf", dc: "15", activationType: "special", condition: attune, self: true })),
      unattuned(itemCheck("Attune: Persuasion", { ability: "cha", skill: "per", dc: "20", activationType: "special", condition: attune, self: true })),
      ...(shipped.includes(HarpOfGildedPlenty.FEAST) ? [] : [itemCast(HarpOfGildedPlenty.FEAST)]),
      ...(shipped.includes(HarpOfGildedPlenty.CALM) ? [] : [itemCast(HarpOfGildedPlenty.CALM, { charges: 1, dc: 19 })]),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Harp of Gilded Plenty: Stalwart Song",
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("10", 20, "system.abilities.cha.check.roll.min")],
      options: { transfer: true, description: "When you make a Charisma check, you can treat a d20 roll of 9 or lower as a 10." },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "5", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      retainActivityUseSpent: true,
    };
  }

  /**
   * Heroes' feast has its own use with no recovery (1d10 + 10 days); calm emotions spends the
   * item's uses and lasts up to an hour.
   */
  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || !activity.name?.startsWith(HarpOfGildedPlenty.FEAST)) continue;
      activity.uses = { spent: activity.uses?.spent ?? 0, max: "1", recovery: [] } as I5eActivity["uses"];
      foundry.utils.setProperty(activity, "consumption.targets", [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    }
    setItemCastCharges(this.data, [{ spell: HarpOfGildedPlenty.CALM, charges: 1, dc: 19 }]);
    setItemCastDetails(this.data, {
      [HarpOfGildedPlenty.FEAST]: { activation: { type: "minute", value: 10, condition: "Play the harp; restore the use after 1d10 + 10 days" } },
      // a duration override without concentration would strip it from the cached spell
      [HarpOfGildedPlenty.CALM]: { duration: { value: "1", units: "hour", special: "", concentration: true } },
    });
  }

}
