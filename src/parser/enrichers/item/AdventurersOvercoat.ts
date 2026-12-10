import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Adventurer's Overcoat (The Griffon's Saddlebag: Book Two): while worn, you and friendly creatures
 * within 5 feet have resistance to cold damage. Yours is a transfer effect; the allies' is an Aura
 * Effects aura, or without it the Overcoat Warmth activity applying the resistance, removed by hand.
 */
export default class AdventurersOvercoat extends DDBEnricherData {

  static WARMTH = "Overcoat Warmth";

  override get activity(): IDDBActivityData {
    return {
      name: AdventurersOvercoat.WARMTH,
      activationType: "special",
      activationCondition: "Friendly creatures within 5 feet of you while you wear the coat (use when they enter or start there)",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "ally",
      data: {
        range: selfRange(),
        target: {
          override: true,
          affects: { count: "", type: "ally", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "5", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "spec", special: "While within 5 feet of the wearer", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const warmth = "Resistance to cold damage while within 5 feet of the wearer of the Adventurer's Overcoat.";
    return [
      {
        name: "Adventurer's Overcoat",
        changes: [helper.damageResistanceChange("cold")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Resistance to cold damage while wearing the coat." },
      },
      {
        name: AdventurersOvercoat.WARMTH,
        activityMatch: AdventurersOvercoat.WARMTH,
        auraeffectsNever: true,
        changes: [helper.damageResistanceChange("cold")],
        options: { transfer: false, durationSeconds: null, expiry: null, description: `${warmth} Delete it when you leave the area.` },
      },
      {
        name: AdventurersOvercoat.WARMTH,
        auraeffectsOnly: true,
        changes: [helper.damageResistanceChange("cold")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: warmth },
        daeStackable: "noneNameOnly",
        auraeffects: {
          applyToSelf: false,
          bestFormula: "",
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: false,
          distanceFormula: "5",
          disposition: 1,
          evaluatePreApply: true,
          overrideName: "",
          script: "",
        },
      },
    ];
  }

}
