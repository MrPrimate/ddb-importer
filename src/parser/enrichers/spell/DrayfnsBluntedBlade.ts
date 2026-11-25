import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A failed save makes the target roll its weapon damage dice twice and take the lower result,
 * which dnd5e has no key for: AC5e's damage disadvantage on weapon attacks. A weapon still
 * corroded when the full minute passes falls to rust.
 */
export default class DrayfnsBluntedBlade extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Drayfn's Blunted Blade",
        options: {
          description: "Roll all weapon damage dice twice and use the lower result. If the spell lasts the full minute, the weapon breaks down into rust or wood chips.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("modifier=dis; actionType.mwak || actionType.rwak", 20, "flags.automated-conditions-5e.damage.modifier"),
        ],
      },
    ];
  }

}
