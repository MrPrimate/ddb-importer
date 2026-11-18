import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Humblewood Tales Field Medic. DDB's diagnosis advantage modifiers are restricted and emit
 * nothing, so with AC5e the advantage is an opt-in on Medicine, Arcana and Religion checks; whether
 * the check is a diagnosis is left to the player. Spare the Dying is a DDB spell grant whose bonus
 * action casting the spell enricher sets; the free Cure Wounds casts come from the spell grant parser.
 */
export default class FieldMedic extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Field Medic",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Field Medic: Diagnosis; description=Advantage when the check diagnoses a curse, disease, possession or affliction.; skill.med || skill.arc || skill.rel",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
