import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Avian Circlet (The Griffon's Saddlebag: Book One): casts animal messenger and speak with animals
 * at will (DDB's casts, fallbacks for a missing spell), which don't affect a creature without a Fly
 * Speed. Once per dawn (its own use), a Magic action touching a willing Beast with a Fly Speed lets
 * you see through its eyes, with its special visual senses, for 1 minute (Share Senses).
 */
export default class AvianCirclet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Share Senses",
      activationType: "action",
      activationCondition: "Touch a willing Beast with a Fly Speed: see through its eyes as well as your own, with any special visual senses it has. End it early at any time (no action required)",
      overrideActivation: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        range: { override: true, value: null, units: "touch", special: "" },
        target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "A willing Beast with a Fly Speed" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
        duration: { value: "1", units: "minute", special: "", override: true },
      },
    };
  }

  static SPELLS = ["Animal Messenger", "Speak with Animals"];

  static CAST_CONDITION = "It doesn't affect a creature without a Fly Speed";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(AvianCirclet.SPELLS.map((spell) => ({ spell, condition: AvianCirclet.CAST_CONDITION })));
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(AvianCirclet.SPELLS.map((spell) => [spell, {
      activation: { type: "action" as const, value: 1, condition: AvianCirclet.CAST_CONDITION },
    }])));
    dropCastFallbacks(this, AvianCirclet.SPELLS);
  }

}
