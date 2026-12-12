import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * "The angel chooses up to three creatures it can see within 30 feet of it. Until the end of the
 * angel's next turn, each target can add a d4 to its attack rolls and saving throws": the die on
 * each target until the end of the angel's next turn. With AC5e the die is an opt-in on each roll,
 * since the target chooses to add it; without AC5e it is a flat rule bonus.
 */
export default class BattlefieldInspiration extends _MonsterFeatureSupport {

  get die(): string | null {
    return (/\bcan add an? (d\d+) to its attack rolls and saving throws\b/i).exec(this.text)?.[1] ?? null;
  }

  get count(): string {
    const word = (/\bchooses up to (\w+) creatures\b/i).exec(this.text)?.[1]?.toLowerCase() ?? "";
    if ((/^\d+$/).test(word)) return word;
    return `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
  }

  get range(): string {
    return (/\bwithin (\d+) feet\b/i).exec(this.text)?.[1] ?? "30";
  }

  override get type(): IDDBActivityType | null {
    return this.die ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.die) return null;
    return {
      targetType: "creature",
      targetCount: this.count,
      noTemplate: true,
      data: { range: rangePatch({ units: "ft", value: this.range, override: true }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const die = this.die;
    if (!die) return [];
    const C = DDBEnricherData.ChangeHelper;
    const optIn = (roll: string) => `bonus=1${die}; optin; name=${this.key}; description=Add ${die} to this ${roll}`;
    const base: IDDBEffectHint = {
      name: `${this.key}: Inspired`,
      options: {
        expiry: "sourceEnd",
        description: `Add ${die} to attack rolls and saving throws until the end of the source's next turn.`,
      },
    };
    return [
      {
        ...base,
        ac5eOnly: true,
        ac5eChanges: [
          C.ac5eChange(optIn("attack roll"), 20, "flags.automated-conditions-5e.attack.bonus"),
          C.ac5eChange(optIn("saving throw"), 20, "flags.automated-conditions-5e.save.bonus"),
        ],
      },
      { ...base, ac5eNever: true, changes: [C.ruleBonusChange("attack", `1${die}`), C.ruleBonusChange("save", `1${die}`)] },
    ];
  }

}
