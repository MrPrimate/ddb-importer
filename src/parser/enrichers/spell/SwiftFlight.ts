import DDBEnricherData from "../data/DDBEnricherData";

/** The touched creature has a 60-foot Fly Speed and can hover until the end of its next turn, then falls if nothing holds it aloft. */
export default class SwiftFlight extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Swift Flight",
        options: {
          expiry: "targetEnd",
          description: "You have a Fly Speed of 60 feet and can hover until the end of your next turn. When the spell ends you fall if you are in the air and nothing holds you aloft.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
          DDBEnricherData.ChangeHelper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
      },
    ];
  }

}
