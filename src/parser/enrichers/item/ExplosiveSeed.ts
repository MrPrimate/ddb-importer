import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Explosive Seed (Explorer's Guide to Wildemount): thrown up to 30 feet as an action, it detonates on
 * impact, each creature within 5 feet of it making a DC 10 Dexterity save for 1d8 bludgeoning damage,
 * half on a success. The blast is a placed sphere, not an area around the thrower.
 */
export default class ExplosiveSeed extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "5", width: "", height: "", units: "ft" },
        },
        damage: { onSave: "half" },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
