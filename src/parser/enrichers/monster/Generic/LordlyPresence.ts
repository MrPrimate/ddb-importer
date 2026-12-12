import DDBDescriptions from "../../../lib/DDBDescriptions";
import TurnStartAuraSave from "./TurnStartAuraSave";
import { rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

interface ILordlyOption {
  name: string;
  id: string;
  statuses?: string[];
  changes?: () => IActiveEffectChangeData[];
}

/**
 * The animal lord's aura save, whose failure applies the option its variant prints: Captivated
 * (Charmed, and Incapacitated while Charmed) for the forager, Fearful (Frightened) for the hunter,
 * Mired (Psychic damage and bewildered: a d4 off its saving throws) for the sage. A variant's stat
 * block prints its one option, which rides on the save. The base stat block prints all three for
 * the variant chosen, so its save rolls nothing and each option is an activity of its own, used on
 * a failed save, as the official module builds it.
 */
export default class LordlyPresence extends TurnStartAuraSave {

  static OPTIONS: ILordlyOption[] = [
    { name: "Captivated", id: "lordlyCaptivate1", statuses: ["Charmed", "Incapacitated"] },
    { name: "Fearful", id: "lordlyFearful001", statuses: ["Frightened"] },
    {
      name: "Mired",
      id: "lordlyMired00001",
      changes: () => [TurnStartAuraSave.ChangeHelper.signedAddChange("-1d4", 20, "system.rolls.ability.save.bonus")],
    },
  ];

  get options(): ILordlyOption[] {
    const text = this.traitText;
    return LordlyPresence.OPTIONS.filter((option) => new RegExp(`\\b${option.name}\\b`).test(text));
  }

  /** The base stat block, offering every variant's option. */
  get offersEvery(): boolean {
    return this.options.length > 1;
  }

  /** The "(3d6) Psychic" damage the Mired option deals. */
  get miredDamage(): I5eDamagePart | null {
    const match = this.traitText.match(/\bMired\b[^]*?\((\d+)d(\d+)\) (\w+) damage/i);
    if (!match) return null;
    return TurnStartAuraSave.basicDamagePart({
      number: Number(match[1]), denomination: Number(match[2]), type: match[3].toLowerCase(), scalingMode: "none",
    });
  }

  override get clearAutoEffects(): boolean {
    return this.options.length > 0;
  }

  override get activity(): IDDBActivityData {
    const activity = super.activity;
    return this.offersEvery && Object.keys(activity).length > 0 ? { ...activity, removeDamageParts: true } : activity;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const base = super.additionalActivities;
    if (!this.offersEvery || base.length === 0) return base;
    const options = this.options.map((option): IDDBAdditionalActivity => {
      const damage = option.name === "Mired" ? this.miredDamage : null;
      return {
        init: { name: option.name, id: option.id, type: damage ? "damage" : "utility" },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateDamage: !!damage,
          damageParts: damage ? [damage] : [],
          includeBaseDamage: false,
          generateTarget: true,
          generateRange: true,
          activationOverride: specialActivation("The target fails the saving throw"),
          targetOverride: targetPatch({
            type: "enemy",
            count: "1",
            choice: false,
            template: templatePatch({ type: "" }),
          }),
          rangeOverride: rangePatch({ units: "ft", value: this.radius ?? "" }),
        },
        overrides: { noConsumeTargets: true },
      };
    });
    return [...base, ...options];
  }

  override get effects(): IDDBEffectHint[] {
    const expiry = DDBDescriptions.nextTurnExpiry(this.traitText)?.expiry ?? "targetEnd";
    return this.options.map((option) => ({
      name: `${option.name}${option.statuses ? `: ${option.statuses.join(" and ")}` : ": Bewildered"}`,
      ...(this.offersEvery ? { activityMatch: option.name } : { activityTypesMatch: [TurnStartAuraSave.ACTIVITY_TYPES.SAVE] }),
      options: { expiry },
      ...(option.statuses ? { statuses: option.statuses } : {}),
      ...(option.changes ? { changes: option.changes() } : {}),
    }));
  }

}
