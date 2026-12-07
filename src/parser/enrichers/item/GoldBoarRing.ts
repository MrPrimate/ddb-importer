import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Gold Boar Ring (Grim Hollow Campaign Guide): sheds Bright Light in a 20 foot radius and Dim Light
 * for an additional 20 feet, even where magic does not function: a light on the wearer's token
 * while the ring is equipped.
 */
export default class GoldBoarRing extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Gold Boar Ring Light",
      // the light shines where magic does not function, so Antimagic must not suppress it
      options: { transfer: true, description: "Bright Light in a 20-foot radius and Dim Light for an additional 20 feet." },
      data: { system: { magical: false } },
      changes: [
        helper.upgradeChange("40", 20, "token.light.dim"),
        helper.upgradeChange("20", 20, "token.light.bright"),
        helper.overrideChange("#f8c377", 20, "token.light.color"),
        helper.overrideChange("0.3", 20, "token.light.alpha"),
      ],
    }];
  }

}
