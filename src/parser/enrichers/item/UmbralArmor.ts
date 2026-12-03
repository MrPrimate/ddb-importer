import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Umbral Armor (Book of Ebon Tides), every armor record: tracking you has Disadvantage (in the
 * description) and so do ranged attacks against you, unless you are in bright light, where every
 * attack against you instead gains +2. Both are AC5e flags on the attacks made against the wearer.
 */
export default class UmbralArmor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Umbral Armor: Trail of Shadows",
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("(rwak || rsak) && !opponentActor.lightLevel.bright", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
          helper.ac5eChange("bonus=2; opponentActor.lightLevel.bright", 20, "flags.automated-conditions-5e.grants.attack.bonus"),
        ],
        options: {
          transfer: true,
          description: "Tracking you has Disadvantage, and so do ranged attacks against you. In bright light neither applies and attack rolls against you gain a +2 bonus.",
        },
      },
    ];
  }

}
