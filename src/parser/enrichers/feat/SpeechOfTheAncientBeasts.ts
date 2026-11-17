import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Humblewood Speech of the Ancient Beasts. The Charisma increase and the three languages come from
 * DDB. The Charisma check advantage only applies against Large or larger beasts, which a check roll
 * has no target to test, so with AC5e it is an opt-in limited to Charisma checks.
 */
export default class SpeechOfTheAncientBeasts extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Speech of the Ancient Beasts",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Speech of the Ancient Beasts: Great Beast; description=Advantage when the check is made against a Large or larger beast.; ability.cha",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
