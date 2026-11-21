import DDBEnricherData from "../data/DDBEnricherData";

export default class OrdersResilience extends DDBEnricherData {

  // Stronger Together depends on a non-Incapacitated ally within 5 feet, so without AC5e it is a
  // toggle; AC5e's checkNearby already leaves out Incapacitated tokens, and needs a count to return
  // a boolean (without one it returns the array, which is truthy even when empty). The ally's own
  // Advantage is the ally's to apply.
  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Stronger Together",
        options: { transfer: true, disabled: true },
        changes: [DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("str")],
      },
      {
        name: "Stronger Together (Automation)",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Advantage on Strength saving throws while within 5 feet of an ally that doesn't have the Incapacitated condition, unless you are Incapacitated.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "ability.str && !rollingActor.statuses.incapacitated && checkNearby(tokenId, 'ally', 5, {count: 1})",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
      },
    ];
  }

}
