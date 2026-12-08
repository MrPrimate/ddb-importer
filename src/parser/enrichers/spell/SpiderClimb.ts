import DDBEnricherData from "../data/DDBEnricherData";

export default class SpiderClimb extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      // the target's walking speed: DAE's legacy application mode would fill @ from the caster
      data: { flags: { dae: { applicationMode: "dnd5e" } } },
      changes: [
        DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.climb"),
      ],
    }];
  }

}
