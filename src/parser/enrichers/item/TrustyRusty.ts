import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Trusty Rusty (Dr Dhrolin's Dictionary of Dinosaurs): DDB's +3 war pick and its 5-foot burrowing
 * speed stand. Advantage on attacks against creatures made of rock or stone is an AC5e opt-in on the
 * pick's attacks (no actor data says what a creature is made of); without AC5e it is a disabled
 * effect to enable for such a target.
 */
export default class TrustyRusty extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Trusty Rusty: Stone Breaker";
    return [
      {
        name,
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on attack rolls with the pick against creatures made of rock or stone.",
        },
        ac5eChanges: [
          helper.ac5eChange(`optin; name=${name}; description=The target is made of rock or stone; ${helper.ac5eSelfItemCondition()}`, 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
      },
      {
        name,
        ac5eNever: true,
        changes: [helper.advantageAttackChange("mwak")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on attack rolls with the pick against creatures made of rock or stone. Enable this effect while attacking such a creature with the pick (it covers every melee weapon attack).",
        },
      },
    ];
  }

}
