import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Torchbearer's Reach (The Griffon's Saddlebag: Book One): a whip handle whose magical flame extends
 * into a 10-foot coil of fire used as a Whip with the Light property, dealing Fire damage instead of
 * Slashing. While held the flame sheds Bright Light in a 20-foot radius and Dim Light for 20 feet more,
 * a light effect that follows the equipped weapon (disable it when you snuff the flame as a Bonus Action).
 */
export default class TorchbearersReach extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.damage.base.types", ["fire"]);
        const properties = (foundry.utils.getProperty(enricher.data, "system.properties") ?? []) as string[];
        foundry.utils.setProperty(enricher.data, "system.properties", [...new Set([...properties, "lgt"])]);
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Torchbearer's Reach: Flame",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "While you hold the weapon its flame sheds Bright Light in a 20-foot radius and Dim Light for an additional 20 feet. Disable this while the flame is snuffed out.",
      },
      tokenChanges: [
        helper.upgradeChange(20, 20, "token.light.bright"),
        helper.upgradeChange(40, 20, "token.light.dim"),
      ],
    }];
  }

}
