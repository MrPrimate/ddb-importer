import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * Planescape Cohort of Chaos. Chaotic Flare is DDB's action, routed here by name: a d4 on the
 * Chaotic Flares table when you roll a 1 or 20 on an attack roll or saving throw, each flare lasting
 * until the end of your next turn (`sourceEnd`). Battle Fury (one creature you choose) and Wailing
 * Winds (creatures in the 15 foot sphere around you, you included) are effects to apply from the
 * card; Disruption Field and Unbound stay description. The effects are built on DDB's action, which
 * merges into the feat with its own activity's effect links.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class CohortOfChaos extends Generic {

  static CHAOTIC_FLARE = "Cohort of Chaos: Chaotic Flare";

  get isFlare(): boolean {
    return this.name === CohortOfChaos.CHAOTIC_FLARE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isFlare) return null;
    return {
      name: CohortOfChaos.CHAOTIC_FLARE,
      activationType: "special",
      activationCondition: "You roll a 1 or a 20 on an attack roll or a saving throw, and no flare is active",
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isFlare) return [];
    return [
      {
        name: "Chaotic Flare: Battle Fury",
        activityMatch: CohortOfChaos.CHAOTIC_FLARE,
        options: {
          expiry: "sourceEnd",
          description: "Advantage on attack rolls and Disadvantage on ability checks.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack"),
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("check"),
        ],
      },
      {
        name: "Chaotic Flare: Wailing Winds",
        activityMatch: CohortOfChaos.CHAOTIC_FLARE,
        options: {
          expiry: "sourceEnd",
          description: "Disadvantage on Wisdom saving throws while in the 15-foot-radius sphere of winds.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleDisadvantageChange("save", { conditions: { k: "roll.ability", v: "wis" } }),
        ],
      },
    ];
  }

}
