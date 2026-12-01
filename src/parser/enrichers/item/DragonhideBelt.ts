import { DDBSources, utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Dragonhide Belt (Fizban's Treasury of Dragons), the root and the +1 to +3 records: +1 to +3 to the
 * save DCs of your ki features (dnd5e has no ki DC field: by hand), and once per dawn, as an action,
 * regain ki points equal to a roll of your Martial Arts die: a negative spend of the monk's Ki
 * (2014) or Monk's Focus (2024) feature (as the Bloodwell Vial's sorcery points), found by its
 * identifier. A belt not parsed with a Monk (a munch) has one activity for each.
 */
export default class DragonhideBelt extends DDBEnricherData {

  /**
   * The monk's resource: Ki on a 2014 Monk, Monk's Focus on a 2024 one. Null with no Monk on the
   * parse (a munch), where a 2014 item is as often carried by a 2024 Monk, so both are built.
   */
  get focusIdentifier(): string | null {
    const parser = this.ddbParser as { ddbData?: IDDBData } | undefined;
    const monk = parser?.ddbData?.character?.classes?.find((klass) => klass.definition.name === "Monk");
    if (!monk) return null;
    const is2014 = DDBSources.homebrewIs2014(monk.definition)
      ?? monk.definition.sources?.every((source) => DDBSources.is2014Source(source)) ?? false;
    return is2014 ? "ki" : "monks-focus";
  }

  /** dnd5e's rules version, or the record's own ruleset where there is no game (tests). */
  get worldIsLegacy(): boolean {
    try {
      return utils.getSetting<string>("rulesVersion", "dnd5e") === "legacy";
    } catch {
      return this.is2014;
    }
  }

  get bonus(): string {
    return (/\+(\d)/).exec(this.ddbParser?.originalName ?? this.name)?.[1] ?? "1";
  }

  /** The resource the primary activity refills: the Monk's, else the world's rules' first. */
  get primaryIdentifier(): string {
    return this.focusIdentifier ?? (this.worldIsLegacy ? "ki" : "monks-focus");
  }

  static LABELS: Record<string, string> = { "ki": "Regain Ki", "monks-focus": "Regain Focus Points" };

  refill(identifier: string): { type: "itemUses"; target: string; value: string } {
    return { type: "itemUses", target: `feat:${identifier}`, value: `-(@scale.${this.classIdentifier("Monk")}.die)` };
  }

  override get activity(): IDDBActivityData {
    const identifier = this.primaryIdentifier;
    return {
      name: DragonhideBelt.LABELS[identifier],
      activationType: "action",
      activationCondition: `Regain ki points equal to a roll of your Martial Arts die. The belt also adds +${this.bonus} to your ki features' save DCs (by hand)`,
      addItemConsume: true,
      additionalConsumptionTargets: [this.refill(identifier)],
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  /** With no Monk on the parse, the other ruleset's resource as a second activity on the same use. */
  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.focusIdentifier) return [];
    const other = this.primaryIdentifier === "ki" ? "monks-focus" : "ki";
    return [{
      duplicate: true,
      overrides: {
        name: DragonhideBelt.LABELS[other],
        addItemConsume: true,
        additionalConsumptionTargets: [this.refill(other)],
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      replaceActivityUses: true,
      descriptionSuffix:
        "<p>Recovery resolves to your Ki (Regain Ki) or Monk’s Focus (Regain Focus Points) feature by its identifier; a belt not imported with a Monk has both, sharing the daily use: delete the one your Monk lacks (dnd5e flags its missing target on the sheet). If yours differs, select that feature in the activity’s second Item Uses consumption target.</p>",
    };
  }

}
