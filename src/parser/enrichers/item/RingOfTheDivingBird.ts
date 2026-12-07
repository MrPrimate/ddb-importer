import DDBEnricherData from "../data/DDBEnricherData";

/** Ring of the Diving Bird (Northlands Worldbook): a Swim Speed equal to any Fly Speed you have. */
export default class RingOfTheDivingBird extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ring of the Diving Bird",
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.fly", 20, "system.attributes.movement.speeds.swim")],
      options: { transfer: true, durationSeconds: null, expiry: null, description: "You have a Swim Speed equal to any Fly Speed you have." },
    }];
  }

}
