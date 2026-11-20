import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Eberron Revenant Blade. The +1 AC applies only while you hold a double-bladed scimitar with two
 * hands, and no dnd5e effect condition can see which weapon is held, so it ships as a disabled
 * effect to toggle, as Great Weapon Master's. The finesse property comes from DDB's Revenant
 * Double-Bladed Scimitar item, which the feat tells you to equip.
 */
export default class RevenantBlade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Revenant Blade: AC Bonus",
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 bonus to AC while you hold a double-bladed scimitar with two hands. Enable or disable as required.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
