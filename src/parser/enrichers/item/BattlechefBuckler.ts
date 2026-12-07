import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Battlechef Buckler (The Griffon's Saddlebag: Book One): Advantage on saving throws against effects
 * that deal fire damage while you wield it (AC5e, on saves whose damage includes fire). Laid over a
 * pot it brings up to 2 gallons of water to the boil in 10 minutes (text).
 */
export default class BattlechefBuckler extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Battlechef Buckler: Fireproof",
      ac5eChanges: [
        DDBEnricherData.ChangeHelper.ac5eChange("damageTypes.fire", 20, "flags.automated-conditions-5e.save.advantage"),
      ],
      options: {
        transfer: true,
        description: "While wielding the Shield, you have Advantage on saving throws against any effect that deals Fire damage.",
      },
    }];
  }

}
