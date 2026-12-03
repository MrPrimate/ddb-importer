import DDBEnricherData from "../data/DDBEnricherData";
import {
  dropCastFallback, finishOwnUseCasts, itemCast, itemCastSpellName, itemFeature, itemUses, ownUseCastFallbacks, ownUseCasts,
  setItemCastDetails, shippedItemSpellNames,
} from "./_ItemActivities";

/**
 * The Borealus (Humblewood Campaign Setting): fire resistance and cold immunity (DDB's modifiers),
 * ray of frost at will, Breath of Winter once per dawn on the item's use (DDB's 100-foot cone, 9d8
 * cold, DC 18 Constitution for half), and Glacial Prison, a 6th-level wall of ice (DC 18) placed
 * within 200 feet, once per 3 days on the cast's own use, which has no automatic recovery and is
 * restored by hand. The parser reads "3 days" onto the attack and the breath, which are instant.
 */
export default class TheBorealus extends DDBEnricherData {

  static BREATH = "Breath of Winter";

  static PRISON = "Wall of Ice";

  static CANTRIPS = [{ spell: "Ray of Frost", atWill: true }];

  static PRISON_DETAILS = {
    activation: { type: "action" as TActivationCost, value: 1, condition: "Glacial Prison: touch the staff to a surface; once every 3 days, restored by hand" },
    range: { value: "200", units: "ft" as TDistanceUnit },
    dc: 18,
    level: 6,
  };

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  /**
   * Glacial Prison's fallback, for wall of ice missing from the compendium: a single use with no
   * recovery, as the cleaned-up cast has, hidden where the item's magic is unavailable.
   */
  static prisonFallback(activity: IDDBAdditionalActivity): IDDBAdditionalActivity {
    const uses: I5eActivity["uses"] = { spent: 0, max: "1", recovery: [] };
    foundry.utils.setProperty(activity, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(activity, "overrides.addActivityConsume", true);
    foundry.utils.setProperty(activity, "overrides.data.uses", uses);
    foundry.utils.setProperty(activity, "overrides.data.visibility.requireMagic", true);
    return activity;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...ownUseCastFallbacks(TheBorealus.CANTRIPS),
      ...ownUseCasts(this, TheBorealus.CANTRIPS),
      TheBorealus.prisonFallback(itemFeature(`Cast ${TheBorealus.PRISON}`, {
        activationType: "action",
        condition: `Cast wall of ice at 6th level (save DC 18) within 200 feet: ${TheBorealus.PRISON_DETAILS.activation.condition}`,
        range: TheBorealus.PRISON_DETAILS.range,
      })),
      ...(shipped.includes(TheBorealus.PRISON)
        ? []
        : [itemCast(TheBorealus.PRISON, { dc: 18, level: 6 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const activity of Object.values(activities)) {
      if (activity.type === "save" && activity.name === "Save") {
        activity.name = TheBorealus.BREATH;
        // the cone blasts from your mouth
        foundry.utils.setProperty(activity, "range", { value: "", units: "self", special: "", override: true });
        // the parser adds the spend only when the item already has a pool, which it can skip building
        foundry.utils.setProperty(activity, "consumption.targets", [
          { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
        ]);
      }
      // a wall DDB ships as an item spell casts on the prison's own use, as ours does
      if (activity.type === "cast" && itemCastSpellName(activity) === TheBorealus.PRISON) {
        activity.uses = { spent: activity.uses?.spent ?? 0, max: "1", recovery: [] };
        foundry.utils.setProperty(activity, "consumption.targets", [
          { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
        ]);
      }
    }
    finishOwnUseCasts(this, TheBorealus.CANTRIPS);
    setItemCastDetails(this.data, { [TheBorealus.PRISON]: TheBorealus.PRISON_DETAILS });
    for (const cast of TheBorealus.CANTRIPS) dropCastFallback(this, cast.spell, `Cast ${cast.spell}`);
    dropCastFallback(this, TheBorealus.PRISON, `Cast ${TheBorealus.PRISON}`);
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      // Glacial Prison's own use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
