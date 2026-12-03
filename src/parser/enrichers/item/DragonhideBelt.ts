import { DDBSources, utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Dragonhide Belt (Fizban's Treasury of Dragons), the root and the +1 to +3 records: +1 to +3 to the
 * save DCs of your ki features (dnd5e has no ki DC field: by hand), and once per dawn, as an action,
 * regain ki points equal to a roll of your Martial Arts die: a negative spend of the monk's Ki
 * (2014) or Monk's Focus (2024) feature (as the Bloodwell Vial's sorcery points), found by its
 * identifier. Both are "monks-focus", as in the dnd5e 2014 SRD, so one activity serves either Monk.
 */
export default class DragonhideBelt extends DDBEnricherData {

  /**
   * Whether the belt is for a 2014 Monk, which names the resource Ki: the Monk on the parse, else
   * (a munch) dnd5e's rules version, or the record's own ruleset where there is no game (tests).
   */
  get forKi(): boolean {
    const parser = this.ddbParser as { ddbData?: IDDBData } | undefined;
    const monk = parser?.ddbData?.character?.classes?.find((klass) => klass.definition.name === "Monk");
    if (monk) {
      return DDBSources.homebrewIs2014(monk.definition)
        ?? monk.definition.sources?.every((source) => DDBSources.is2014Source(source)) ?? false;
    }
    try {
      return utils.getSetting<string>("rulesVersion", "dnd5e") === "legacy";
    } catch {
      return this.is2014;
    }
  }

  get bonus(): string {
    return (/\+(\d)/).exec(this.ddbParser?.originalName ?? this.name)?.[1] ?? "1";
  }

  override get activity(): IDDBActivityData {
    return {
      name: this.forKi ? "Regain Ki" : "Regain Focus Points",
      activationType: "action",
      activationCondition: `Regain ki points equal to a roll of your Martial Arts die. The belt also adds +${this.bonus} to your ki features' save DCs (by hand)`,
      addItemConsume: true,
      additionalConsumptionTargets: [
        { type: "itemUses", target: "feat:monks-focus", value: `-(@scale.${this.classIdentifier("Monk")}.die)` },
      ],
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      replaceActivityUses: true,
    };
  }

}
