import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses } from "./_ItemActivities";

/**
 * Ebon Fulcrum Lens (Abomination Vaults): while attuned you have the Incorporeal Movement trait,
 * taking 1d10 force if you end your turn inside an object (DDB's damage, which spent a charge, now
 * free and on you), and unless you are normally incorporeal your Constitution drops by 4 (a transfer
 * effect; the minimum of 1 is by hand). 3 charges, regained only by a secret ritual or Nhimbaloth's
 * power (DDB's parse restored them at dusk). Gain Nhimbaloth's Power (a Magic action, 1 charge)
 * doubles your Speed and grants an extra limited action for 1 minute. Deathless Rejuvenation (1
 * charge, once per dusk) is for an Undead that revives itself, with +1 to saves and spell attacks for
 * 24 hours after.
 */
export default class EbonFulcrumLens extends DDBEnricherData {

  static POWER = "Gain Nhimbaloth's Power";
  static REJUVENATE = "Deathless Rejuvenation";

  override get activity(): IDDBActivityData {
    return {
      name: "Incorporeal Movement: Inside an Object",
      activationType: "special",
      activationCondition: "You end your turn inside an object while moving through creatures and objects as if they were Difficult Terrain",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(EbonFulcrumLens.POWER, {
        activationType: "action",
        condition: "While holding the lens, stare intently into it: you gain an additional action on each of your turns, usable only to take the Attack (one attack only), Dash, Disengage, Hide, or Utilize action (or Corrupting Gaze, Etherealness, Horrifying Visage, or Possession, if you have them)",
        charges: "1",
        duration: { value: "1", units: "minute" },
        effects: true,
      }),
      itemFeature(EbonFulcrumLens.REJUVENATE, {
        condition: "You are an Undead that can revive itself when destroyed, reduced to 0 Hit Points: rejuvenate after 1 hour, regaining all Hit Points. For 24 hours you know whenever the creatures that killed you come within 90 feet of the lens",
        charges: "1",
        period: "dusk",
        duration: { value: "24", units: "hour" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ebon Fulcrum Lens: Sapped Life Force",
        // a bounded subtract: reduced by 4, to a minimum of 1
        changes: [helper.subtractChange("4>=1", 20, "system.abilities.con.value")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Your Constitution score is reduced by 4, to a minimum of 1, until you are no longer attuned to the lens. It applies while the lens is equipped, so keep it equipped while attuned. Not if you are normally incorporeal: disable this effect." },
      },
      {
        name: "Ebon Fulcrum Lens: Nhimbaloth's Power",
        activityMatch: EbonFulcrumLens.POWER,
        changes: [helper.movementMultiplierChange(2)],
        options: { transfer: false, durationSeconds: 60, description: "Your Speed is doubled, and you gain an additional action on each of your turns (Attack (one attack only), Dash, Disengage, Hide, or Utilize)." },
      },
      {
        name: "Ebon Fulcrum Lens: Unholy Power",
        activityMatch: EbonFulcrumLens.REJUVENATE,
        changes: [
          helper.signedAddChange("1", 20, "system.bonuses.abilities.save"),
          helper.signedAddChange("1", 20, "system.bonuses.msak.attack"),
          helper.signedAddChange("1", 20, "system.bonuses.rsak.attack"),
        ],
        options: { transfer: false, durationSeconds: 86400, description: "A +1 bonus to saving throws and spell attack rolls for 24 hours after rejuvenating." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
