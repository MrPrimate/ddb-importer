import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Bred to the Saddle: the gerridae "can't be charmed or frightened while it has a rider", a disabled
 * transfer effect with both condition immunities to switch on while it is ridden.
 */
export default class BredToTheSaddle extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const C = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Bred to the Saddle",
        options: { transfer: true, disabled: true, description: "Enable while the gerridae has a rider: it can't be Charmed or Frightened." },
        changes: [C.conditionImmunityChange("charmed"), C.conditionImmunityChange("frightened")],
      },
    ];
  }

}
