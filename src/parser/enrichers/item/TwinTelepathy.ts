import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Twin Telepathy (Obojima: Tales from the Tall Grass): shared with another creature, each drinking
 * half, it lets the two communicate telepathically across any distance for 24 hours. Share targets
 * you and that creature with a custom language entry for the link, which is between the two of them
 * only, so a telepathy range would overstate it.
 */
export default class TwinTelepathy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Share",
      activationCondition: "You and one other creature each drink half the potion",
      targetType: "creature",
      targetCount: "2",
      overrideTarget: true,
      noTemplate: true,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Twin Telepathy",
        // custom languages are semicolon separated, so the entry carries its own separator
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange(";Telepathy with the other drinker (any distance)", 20, "system.traits.languages.custom")],
        options: { transfer: false, description: "You and the other drinker can communicate telepathically across any distance for 24 hours." },
      },
    ];
  }

}
