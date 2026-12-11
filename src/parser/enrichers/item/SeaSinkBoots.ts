import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Sea Sink Boots (Obojima: Tales from the Tall Grass): weighted boots of the Mariners' Guild. While you
 * wear them your nonmagical speeds are reduced to 10 feet, you descend through water at 100 feet a round,
 * and you walk the ocean floor as if not buoyant. DDB types them as a one-use consumable trinket: they
 * become a worn wondrous item (a trinket in dnd5e) whose transferred effect caps every speed you have at
 * 10 feet (a magical speed is restored by disabling it), with the parse's use and action utility
 * dropped.
 */
export default class SeaSinkBoots extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "equipment",
      parsingType: "wondrous",
      replaceDefaultActivity: false,
    };
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "", autoDestroy: false }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sea Sink Boots",
        changes: DDBEnricherData.ChangeHelper.speedCapChanges(10),
        options: {
          transfer: true,
          durationSeconds: null,
          description: "Your nonmagical speeds are reduced to 10 feet, you descend into water at 100 feet per round, and you can walk across the ocean floor as if you weren't buoyant.",
        },
      },
    ];
  }

}
