import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heliana's Cat's Caress. DDB's advantage on claw attacks against a creature you are grappling is
 * restricted and emits nothing, so with AC5e it applies to claw attacks against a grappled target;
 * AC5e cannot check who is doing the grappling. The bonus attacks and equipping are DDB's actions.
 */
export default class CatsCaress extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cat's Caress: Grappled Target",
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on claw attacks against a creature you are grappling. AC5e cannot check who is doing the grappling.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "opponentActor.statuses.grappled && item.type?.baseItem === 'claw'",
            20,
            "flags.automated-conditions-5e.attack.advantage",
          ),
        ],
      },
    ];
  }

}
