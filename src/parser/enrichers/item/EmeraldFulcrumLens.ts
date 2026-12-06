import DDBEnricherData from "../data/DDBEnricherData";
import { fulcrumInfuseAttack } from "./_FulcrumLens";
import { itemFeature } from "./_ItemActivities";

/**
 * Emerald Fulcrum Lens (Abomination Vaults): necrotic Resistance (DDB's). Grim Resistance is DDB's
 * 8d4 + 8 heal once per dusk, now on you (it targeted a creature in an area), with Advantage on saves
 * against spells and other magical effects until the end of your next turn (midi-qol's magic
 * resistance or an AC5e spell condition; a marker without either). Undying, the Constitution save
 * (DC 5 plus the damage) to drop to 1 Hit Point instead of 0, is a utility; healing magic failing on
 * you and the extra 4 Hit Points per Hit Die are by hand. Infuse Nhimbaloth's Tenacity is a +7 melee
 * attack.
 */
export default class EmeraldFulcrumLens extends DDBEnricherData {

  static GRIM = "Grim Resistance";

  override get activity(): IDDBActivityData {
    return {
      name: EmeraldFulcrumLens.GRIM,
      activationType: "action",
      activationCondition: "Grasp the lens tightly with one hand and draw out Nhimbaloth's magic",
      overrideActivation: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Undying", {
        condition: "Damage reduces you to 0 Hit Points, unless it is Radiant or from a Critical Hit: make a Constitution saving throw (DC 5 plus the damage taken); on a success you drop to 1 Hit Point instead",
      }),
      fulcrumInfuseAttack("Infuse Nhimbaloth's Tenacity", "7"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Emerald Fulcrum Lens: Grim Resistance",
        activityMatch: EmeraldFulcrumLens.GRIM,
        midiChanges: [helper.customChange("1", 20, "flags.midi-qol.magicResistance.all")],
        ac5eChanges: [helper.ac5eChange("isSpell", 20, "flags.automated-conditions-5e.save.advantage")],
        options: {
          transfer: false,
          expiry: "sourceEnd",
          description: "Advantage on saving throws against spells and other magical effects until the end of your next turn.",
        },
      },
    ];
  }

}
