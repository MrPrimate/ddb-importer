import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Mizzium Armor (Guildmasters' Guide to Ravnica), one record per armor: critical hits against the
 * wearer become normal hits (DDB's critical-hit immunity, carried for midi-qol and AC5e by the
 * effect generator), and a successful Strength or Constitution save against a magical effect that
 * deals half damage on a success deals none. midi-qol's semiSuperSaver covers the saves, for any
 * source rather than magical ones only.
 */
export default class MizziumArmor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Mizzium Armor: Saving Throws",
      midiOnly: true,
      midiChanges: [
        DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.semiSuperSaver.str"),
        DDBEnricherData.ChangeHelper.customChange("1", 20, "flags.midi-qol.semiSuperSaver.con"),
      ],
      options: {
        transfer: true,
        description: "A successful Strength or Constitution save against a magical effect that deals half damage on a success deals no damage instead.",
      },
    }];
  }

}
