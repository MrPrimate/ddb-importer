import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, setItemCastDetails } from "./_ItemActivities";

/**
 * Sagittarian Vestments (The Griffon's Saddlebag: Book Two), any medium or heavy armor, whose
 * benefits mostly work unattuned (optional attunement): Advantage on Wisdom (Medicine) checks, and a
 * bonus action to touch a dying creature and stabilize it (Stabilize), rolling a d20 that on a 20 gives
 * it 1 hit point (Natural 20). Attuned, a bonus action casts spiritual weapon as a bow sharing your
 * space (spell attack +5, spellcasting modifier +2), once per dawn (DDB's). Attuning curses you until
 * remove curse: -5 to Dexterity (Stealth) checks and half your standing jump (Curse, applied to you).
 * DDB's effect, which put the curse's penalty on the armor for everyone, is replaced.
 */
export default class SagittarianVestments extends DDBEnricherData {

  static STABILIZE = "Stabilize";

  static NATURAL_20 = "Stabilize: Natural 20";

  static CURSE = "Curse";

  override get activity(): IDDBActivityData {
    return {
      name: SagittarianVestments.STABILIZE,
      activationType: "bonus",
      activationCondition: "Speak the command word and touch a dying creature: it becomes stable. Roll the d20; on a 20 it regains 1 hit point",
      targetType: "creature",
      targetCount: "1",
      noeffect: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d20", name: "Stabilize Roll" },
        duration: { value: "", units: "inst", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(SagittarianVestments.NATURAL_20, DDBEnricherData.basicDamagePart({ bonus: "1", types: ["healing"] }), {
        activationType: "special",
        condition: "The Stabilize roll is a 20",
        range: { value: null, units: "touch" },
        data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
      }),
      itemFeature(SagittarianVestments.CURSE, {
        condition: "When you attune to the armor: the curse lasts until you are targeted by remove curse (delete the effect then)",
        duration: { value: "", units: "perm" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Sagittarian Vestments",
        changes: [helper.skillRollModeChange("med", helper.ADVANTAGE)],
        options: { transfer: true, durationSeconds: null, expiry: null },
      },
      {
        name: "Sagittarian Vestments: Curse",
        activityMatch: SagittarianVestments.CURSE,
        changes: [helper.addChange("-5", 20, "system.skills.ste.roll.bonus")],
        // applied to the actor, so taking the armor off or unattuning does not lift it
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Your legs become hooved and equine, you take a -5 penalty to Dexterity (Stealth) checks, and the distance you can jump without a running start is halved, until you are targeted by remove curse.",
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    // the Medicine Advantage and the stabilizing touch work unattuned; the cast and the curse need it
    if ("attunement" in this.data.system) foundry.utils.setProperty(this.data, "system.attunement", "optional");
    setItemCastDetails(this.data, {
      "Spiritual Weapon": {
        activation: {
          type: "bonus",
          value: 1,
          condition: "The weapon is a bow that shares your space and moves with you instead of moving on its own. Its attacks are ranged spell attacks with spectral arrows (range 30 feet) rather than melee ones; use +2 as your spellcasting ability modifier for its damage",
        },
        attack: 5,
      },
    });
    const attuned = [SagittarianVestments.CURSE];
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      const needsAttunement = activity.type === "cast" || attuned.includes(activity.name ?? "");
      foundry.utils.setProperty(activity, "visibility.requireMagic", false);
      foundry.utils.setProperty(activity, "visibility.requireAttunement", needsAttunement);
    }
  }

}
