import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Create Lucky Stone: a creature other than the nichny wearing or carrying the imbued stone has a
 * +1 bonus to saving throws. The effect goes on the creature given the stone and lasts until the
 * nichny ends it; the limit of three stones is by hand.
 */
export default class CreateLuckyStone extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Lucky Stone",
        options: { description: "+1 bonus to saving throws while wearing or carrying the nichny's lucky stone." },
        changes: [DDBEnricherData.ChangeHelper.ruleBonusChange("save", "1")],
      },
    ];
  }

}
