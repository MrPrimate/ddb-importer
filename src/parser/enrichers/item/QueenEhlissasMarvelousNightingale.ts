import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * The nightingale's 6 charges (1d6 + 1 back at dawn) pay for its spells by level; Speak with
 * Animals, Detect Evil and Good and the Zone of Truth aura are free, and Counterspell is once per
 * dawn. DDB ships each spell's cost as its own limited use, so the casts are reshaped here. Ensemble
 * Casting (every spell but the Zone of Truth aura and Counterspell) is a Bonus Action while the bird
 * sings within 60 feet of you, as the official item. The Zone of Truth aura takes no action: it is a
 * 15-foot Emanation from the bird while it sings, so the cast is special and placed by hand there.
 */
export default class QueenEhlissasMarvelousNightingale extends DDBEnricherData {

  static CHARGE_COSTS: Record<string, number> = {
    "Prismatic Spray": 6,
    "Delayed Blast Fireball": 6,
    "Greater Restoration": 4,
    "Compulsion": 3,
    "Slow": 2,
    "Calm Emotions": 1,
  };

  static FREE = ["Speak with Animals", "Detect Evil and Good", "Zone of Truth"];

  static ENSEMBLE_ACTIVATION: I5eActivityActivation = { type: "bonus", value: 1, condition: "While the nightingale is singing and within 60 feet of you", override: true };

  static AURA_OF_TRUTH: Pick<I5eCastActivity, "activation" | "range"> = {
    activation: { type: "special", value: null, condition: "While the nightingale sings", override: true },
    range: { value: null, units: "spec", special: "A 15-foot Emanation originating from the nightingale", override: true },
  };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Begin Singing",
      activationType: "action",
      targetType: "self",
      noConsumeTargets: true,
      data: {
        duration: { override: true, value: "10", units: "minute" },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]),
      // only the Counterspell cast has a pool of its own
      retainActivityUseSpent: true,
    };
  }

  override async customFunction({ name, activity }: ICustomFunctionOptions) {
    if (!activity || !name) return;
    const cast = activity.data as I5eCastActivity;
    const cost = QueenEhlissasMarvelousNightingale.CHARGE_COSTS[name];
    if (cost || ["Speak with Animals", "Detect Evil and Good"].includes(name)) {
      cast.activation = { ...cast.activation, ...QueenEhlissasMarvelousNightingale.ENSEMBLE_ACTIVATION };
    }
    if (cost) {
      cast.uses = { spent: 0, max: "", recovery: [] };
      cast.consumption = {
        ...cast.consumption,
        targets: [{ type: "itemUses", target: "", value: String(cost), scaling: { mode: "", formula: "" } }],
      };
    } else if (QueenEhlissasMarvelousNightingale.FREE.includes(name)) {
      cast.uses = { spent: 0, max: "", recovery: [] };
      cast.consumption = { ...cast.consumption, targets: [] };
      if (name === "Zone of Truth") Object.assign(cast, foundry.utils.deepClone(QueenEhlissasMarvelousNightingale.AURA_OF_TRUTH));
    } else if (name === "Counterspell") {
      cast.uses = { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] };
      cast.consumption = {
        ...cast.consumption,
        targets: [{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }],
      };
      cast.activation = { ...cast.activation, type: "reaction", override: true };
    }
  }

}
