import DDBEnricherData from "../data/DDBEnricherData";
import { escapeCheck, regionPlacerData, regionTrigger } from "../data/RegionBuilders";
import { itemFeature } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Astral Luggage (Heliana's Guide to Monster Hunting: Part 1): each fastening is an action that throws
 * the luggage to a point within 30 feet, once a dawn each. Ebony Clasp places the 2014 black
 * tentacles' 20-foot square of difficult terrain for a minute without Concentration; its region fires
 * the Dexterity save (DC 13, or 15 Very Rare, 3d6 bludgeoning and Restrained) when a creature enters
 * or starts its turn there, with the crushing damage and the escape check beside it (the attuned
 * thrower is immune). Very Rare adds the Amethyst Buckle (conjure anomaly, by hand) and the Moonstone
 * Dial (a portal to another plane until the end of your next turn). Attunement only enhances the
 * fastenings, so nothing waits for it. DDB's unsuffixed record reads as Uncommon.
 */
export default class AstralLuggage extends DDBEnricherData {

  static CLASP = "Ebony Clasp";

  static TENTACLES = "Ebony Clasp: Tentacles";

  static CRUSHED = "Ebony Clasp: Crushed";

  get recordName(): string {
    return this.ddbName;
  }

  get dc(): string {
    return rarityValue(this.recordName, { uncommon: "13", "very rare": "15" });
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  // the clasp places black tentacles' area, and its region fires the save as the 2014 spell does
  override get activity(): IDDBActivityData {
    const placer = regionPlacerData(AstralLuggage.CLASP, {
      template: { type: "square", size: "20" },
      range: "30",
      activationCondition: "Throw the luggage at a point within 30 feet: the area is affected by black tentacles for 1 minute (no Concentration). If you are attuned, you are immune",
      duration: durationPatch({ units: "minute", value: "1", special: "" }),
      uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
      behaviors: [
        DDBEnricherData.BehaviorHelper.difficultTerrain(),
        DDBEnricherData.BehaviorHelper.activity({
          events: ["tokenEnter", "tokenTurnStart"],
          activityName: AstralLuggage.TENTACLES,
          enterOn: "movement",
        }),
      ],
    });
    foundry.utils.setProperty(placer, "data.visibility.requireMagic", false);
    return placer;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const tentacles = [
      regionTrigger(AstralLuggage.TENTACLES, {
        condition: "Enters the area for the first time on a turn or starts its turn there, not already restrained by the tentacles (use Crushed for those). The thrower is immune if attuned",
        save: { ability: ["dex"], dc: this.dc },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["bludgeoning"] })],
      }),
      regionTrigger(AstralLuggage.CRUSHED, {
        condition: "Starts its turn in the area already restrained by the tentacles",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["bludgeoning"] })],
      }),
      // the 2014 spell's escape is a Strength or Dexterity check, here Athletics or Acrobatics
      escapeCheck(this.dc),
    ].map((activity) => {
      foundry.utils.setProperty(activity, "overrides.data.visibility.requireMagic", false);
      return activity;
    });
    if (!rarityAtLeast(this.recordName, "very rare", "uncommon")) return tentacles;
    return [
      ...tentacles,
      itemFeature("Amethyst Buckle", {
        activationType: "action",
        condition: "Throw the luggage at a point within 30 feet: it casts conjure anomaly (no Concentration). The aberration is under your control if you are attuned, otherwise hostile to all",
        period: "dawn",
        range: { value: "30", units: "ft" },
      }),
      itemFeature("Moonstone Dial", {
        activationType: "action",
        condition: "Set the dial to a plane and throw the luggage to a point within 30 feet: its opening is a portal to a random place on that plane (a chosen place if attuned, as teleport) for Medium or smaller creatures, until the luggage folds away to that place at the end of your next turn",
        period: "dawn",
        range: { value: "30", units: "ft" },
        duration: { value: "", units: "spec", special: "Until the end of your next turn" },
      }),
    ].map((activity) => {
      foundry.utils.setProperty(activity, "overrides.data.visibility.requireMagic", false);
      return activity;
    });
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Restrained",
      activityMatch: AstralLuggage.TENTACLES,
      statuses: ["Restrained"],
      // held until the escape or until the tentacles vanish, not for a fresh minute from the save
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Restrained by the tentacles until you escape or the tentacles disappear." },
    }];
  }

}
