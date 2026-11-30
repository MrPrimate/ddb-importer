import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Flying Chariot (Mythic Odysseys of Theros): a container (NON_CONTAINERS leaves it out), so it
 * cannot hold activities. Its riders and the creatures pulling it gain +1 AC, which DDB's modifier
 * made an always-on transfer bonus for whoever carries it in their inventory. The bonus is a
 * disabled transfer effect instead, enabled while riding or pulling; other riders and pullers
 * apply it themselves. The chariot rules (half cover, mounting, flying when pulled by fliers) are
 * text.
 */
export default class FlyingChariot extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Flying Chariot: Riding",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.attributes.ac.bonus")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 AC while riding in or pulling the chariot. Enable this effect while you do.",
        },
      },
    ];
  }

}
