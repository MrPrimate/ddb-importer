import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { weaponRestrictions } from "../../data/ActivityShapes";

export default class ChromaticInfusion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Chromatic Infusion",
      data: {
        restrictions: weaponRestrictions({ allowMagical: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      { type: "acid", img: "icons/magic/acid/dissolve-bone-white.webp" },
      { type: "cold", img: "icons/magic/water/barrier-ice-crystal-wall-jagged-blue.webp" },
      { type: "fire", img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp" },
      { type: "lightning", img: "icons/magic/lightning/bolt-strike-blue.webp" },
      { type: "poison", img: "icons/skills/toxins/poison-bottle-corked-fire-green.webp" },
    ].map((element) => {
      return {
        type: "enchant",
        name: `Chromatic Infusion: ${utils.capitalize(element.type)}`,
        data: {
          img: element.img,
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange(`{} [Chromatic Infusion ${utils.capitalize(element.type)}]`, 20, "name"),
          DDBEnricherData.ChangeHelper.unsignedAddChange(`[["1d4", "${element.type}"]]`, 20, "system.damage.parts"),
        ],
      };
    });
  }

}
