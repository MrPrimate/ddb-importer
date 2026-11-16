import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron Gatekeeper Initiate, the "Protection Against Aberrations" DDB action. The
 * roll stays a manual d4 for the player; with AC5e the d4 is an opt-in on saves against an
 * Aberration, since only the player knows whether the save is against its magic.
 */
export default class GatekeeperInitiateProtectionAgainstAberrations extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "rollGateIPAAfNe0",
      name: "Protection Against Aberrations",
      activationType: "special",
      activationCondition: "You make a saving throw against the magic abilities of an Aberration or a spell cast by an Aberration",
      targetType: "self",
      data: {
        roll: {
          prompt: false,
          visible: true,
          name: "Save Bonus",
          formula: "1d4",
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Protection Against Aberrations",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=1d4; optin; opponentActor.creatureType.includes('aberration')",
            20,
            "flags.automated-conditions-5e.save.bonus",
          ),
        ],
      },
    ];
  }

}
