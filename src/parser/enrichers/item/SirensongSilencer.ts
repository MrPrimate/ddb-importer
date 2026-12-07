import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";

/**
 * Sirensong Silencer (The Griffon's Saddlebag: Book One): placed over your ear as a Magic action (Don the
 * Cuff, DDB's utility), it gives Advantage on saves to avoid or end Charmed (an AC5e opt-in, or a disabled
 * toggle; DDB's modifiers carry a restriction, so the parse builds none). Tapping it twice, no action,
 * deafens you until tapped again (Tapped, a disabled Deafened toggle).
 */
export default class SirensongSilencer extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Don the Cuff",
      activationCondition: "Place the golden ear cuff over your ear",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...optinSaveAdvantage(
        "Sirensong Silencer: Steady Mind",
        "a save to avoid or end the Charmed condition",
        "Advantage on saving throws to avoid or end the Charmed condition while wearing the cuff.",
      ),
      {
        name: "Sirensong Silencer: Tapped",
        statuses: ["Deafened"],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Deafened, though you can faintly hear the sound of the ocean. Tap the cuff twice (no action required) to toggle this effect.",
        },
      },
    ];
  }

}
