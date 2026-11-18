import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Valda's Spire Iron Hero. Underdog's Resolve is +2 AC against an attacker whose CR is higher than
 * your level: AC5e's modifyAC reads the attacker as the rolling actor, and a character attacker
 * has no CR so it never qualifies. Without AC5e the bonus ships as a disabled toggle, since left on
 * it would count against every attacker. Vengeful Strike and Heroic Intervention are DDB's actions.
 */
export default class IronHero extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Underdog's Resolve";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=2; Number(rollingActor.details?.cr ?? -1) > Number(opponentActor.details?.level ?? 0)",
            20,
            "flags.automated-conditions-5e.modifyAC",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+2 AC against attacks from a creature whose CR is higher than your level.",
        },
      },
      {
        name,
        ac5eNever: true,
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("2", 20, "system.attributes.ac.bonus"),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "+2 AC against attacks from a creature whose CR is higher than your level. Enable this effect when such a creature attacks you.",
        },
      },
    ];
  }

}
