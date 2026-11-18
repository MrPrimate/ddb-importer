import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heliana's Spray 'n' Pray. DDB's four actions carry the feat's uses (reload, the two bonus attacks,
 * close-range shooting); the extra-attack penalty lives on the tommybow/magitech action's own
 * enricher. Ignoring the disadvantage for a hostile creature within 5 feet is a midi-qol flag or an
 * AC5e range toggle.
 */
export default class SprayNPray extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const options = {
      transfer: true,
      // a transfer effect on a feat with DDB actions would otherwise take an action's duration
      durationSeconds: null,
      expiry: null,
    };
    return [
      {
        name: "Spray 'n' Pray: Close Range",
        midiOnly: true,
        options,
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.ignoreNearbyFoes"),
        ],
      },
      {
        name: "Spray 'n' Pray: Close Range",
        ac5eOnly: true,
        options,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("noNearbyFoeDisadvantage", 20, "flags.automated-conditions-5e.range"),
        ],
      },
    ];
  }

}
