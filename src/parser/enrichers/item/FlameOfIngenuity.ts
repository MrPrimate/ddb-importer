import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration, permanentDuration } from "../data/ActivityShapes";

/**
 * Flame of Ingenuity (Humblewood Tales): the lantern's flame always sheds bright light in 30 feet and
 * dim light 30 feet more (a transfer light effect; invisible creatures and illusions in the bright light
 * are revealed, described), and a Bonus Action dims it to dim light in 5 feet. Rerolling a 1 or 2 on an
 * Intelligence check is described. Arcane Rekindling regains up to 5 levels of spell slots after a
 * minute's meditation, once per dawn (DDB's use, which its parse spent on the Bonus Action).
 */
export default class FlameOfIngenuity extends DDBEnricherData {

  static DIM = "Dim the Flame";

  override get activity(): IDDBActivityData {
    return {
      name: "Arcane Rekindling",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "Meditate on the flame: regain up to 5 levels' worth of expended spell slots, divided as you choose",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(FlameOfIngenuity.DIM, {
        activationType: "bonus",
        condition: "Speak the command word to reduce the flame to dim light in a 5-foot radius, or again to restore it",
        duration: permanentDuration(),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const light = (bright: number, dim: number) => [
      helper.upgradeChange(bright, 20, "token.light.bright"),
      helper.upgradeChange(dim, 20, "token.light.dim"),
      helper.overrideChange("#f8c377", 20, "token.light.color"),
      helper.overrideChange("0.4", 20, "token.light.alpha"),
    ];
    return [
      {
        name: "Flame of Ingenuity: Light of Revelation",
        tokenChanges: light(30, 60),
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Bright light in a 30-foot radius and dim light for an additional 30 feet. Invisible creatures and objects in the bright light are visible, and illusions in it appear as spectral forms. When you roll a 1 or 2 on an Intelligence check, you can reroll the die and must use the new roll. Keep this effect on while the flame is dimmed: the Dimmed effect lowers it.",
        },
      },
      {
        name: "Flame of Ingenuity: Dimmed",
        activityMatch: FlameOfIngenuity.DIM,
        // only lowers the token's light, so once the flame is unequipped nothing is shed
        tokenChanges: [
          helper.downgradeChange("0", 30, "token.light.bright"),
          helper.downgradeChange("5", 30, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "The flame sheds only dim light in a 5-foot radius. This lowers any other light on your token too. Remove this effect to restore it." },
      },
    ];
  }

}
