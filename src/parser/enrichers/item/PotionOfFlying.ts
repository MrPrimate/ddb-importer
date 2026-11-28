import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Potion of Flying: a Fly Speed equal to your Speed for an hour, and you can hover. DDB's modifier
 * gives the fly speed; the hover, which the official item also sets, is added to the same effect.
 */
export default class PotionOfFlying extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        noCreate: true,
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
      },
    ];
  }

}
