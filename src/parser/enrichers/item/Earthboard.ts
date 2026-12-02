import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Earthboard (Tal'Dorei Campaign Setting Reborn): while standing on it, your speed becomes 60 feet and
 * you have a 20-foot burrowing speed (Ride the Earthboard, an effect you apply and end: DDB's was
 * always on). Slamming down at the end of a 60-foot long jump makes each creature on the ground
 * within 20 feet save (DC 14 Strength) or fall Prone (the parsed save, retimed); as an action the
 * burrowing speed becomes 60 feet until the start of your next turn.
 */
export default class Earthboard extends DDBEnricherData {

  static RIDE = "Ride the Earthboard";

  static DIVE = "Deep Burrow";

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Shockwave",
      activationType: "special",
      activationCondition: "You end a long jump made by ramping off solid earth and slam into the ground: each creature standing on the ground within 20 feet",
      noConsumeTargets: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "20", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { onSave: "none", parts: [] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(Earthboard.RIDE, {
        condition: "Step onto the board over solid ground, not liquid (dismounting needs no action); it ends when you end your turn not standing on it",
        duration: { value: "", units: "spec", special: "While standing on the earthboard" },
        effects: true,
      }),
      itemFeature(Earthboard.DIVE, {
        activationType: "action",
        condition: "While standing on the earthboard",
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Earthboard: Riding",
        activityMatch: Earthboard.RIDE,
        changes: [
          helper.upgradeChange("60", 20, "system.attributes.movement.speeds.walk"),
          helper.upgradeChange("20", 20, "system.attributes.movement.speeds.burrow"),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Your speed is 60 feet over solid ground (not liquid surfaces) and you have a burrowing speed of 20 feet, tunnelling through earth and solid rock, while standing on the earthboard." },
      },
      {
        name: "Earthboard: Prone",
        activityMatch: "Shockwave",
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null },
      },
      {
        name: "Earthboard: Deep Burrow",
        activityMatch: Earthboard.DIVE,
        changes: [helper.upgradeChange("60", 30, "system.attributes.movement.speeds.burrow")],
        options: { transfer: false, expiry: "sourceStart", description: "A burrowing speed of 60 feet until the start of your next turn." },
      },
    ];
  }

}
