import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemCast, shippedItemSpellNames } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Wand of Winter: 7 charges (1d6 + 1 back at dawn) casting Ray of Frost (free, or 1 charge at 5th
 * level; +5 to hit), Sleet Storm (3 charges, DC 15) or Ice Storm (4 charges, DC 15); spending the
 * last charge calls for a d20, and a 20 destroys the wand. A cast cantrip scales with whoever holds
 * the wand, so Ray of Frost is two fixed ranged spell attacks instead: 1d8 cold for free and the
 * 5th-level 2d8 for a charge, each slowing the target by 10 feet until the start of your next turn.
 * Sleet Storm and Ice Storm are casts, built when DDB ships no item spell.
 */
export default class WandOfWinter extends DDBEnricherData {

  static RAY = "Ray of Frost";

  static RAY_5TH = "Ray of Frost (5th Level)";

  #ray(name: string, dice: number, charges: number): IDDBAdditionalActivity {
    const parts = [DDBEnricherData.basicDamagePart({ number: dice, denomination: 8, type: "cold" })];
    return {
      init: { name, type: DDBEnricherData.ACTIVITY_TYPES.ATTACK, id: utils.namedIDStub(name, { prefix: "ddbItem" }) },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateActivation: true,
        generateConsumption: false,
        generateRange: true,
        generateTarget: true,
        includeBaseDamage: false,
        damageParts: parts,
        activationOverride: { type: "action", value: 1, condition: "" },
        rangeOverride: { override: true, value: "60", units: "ft", special: "" },
        targetOverride: { override: true, affects: { count: "1", type: "creature" }, template: {} },
      },
      overrides: {
        noConsumeTargets: charges === 0,
        addItemConsume: charges > 0,
        ...(charges > 0 ? { itemConsumeValue: `${charges}` } : {}),
        allowCritical: true,
        data: {
          attack: { ability: "none", bonus: "5", flat: true, type: { value: "ranged", classification: "spell" } },
          damage: { includeBase: false, parts },
          duration: { value: "", units: "inst", special: "", override: true },
          // the wand works only for someone attuned to it; dnd5e leaves attack activities visible
          // unless requireMagic is set, from which it derives the attunement gate
          visibility: { requireMagic: true },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    const casts = [
      { spell: "Sleet Storm", charges: 3, dc: 15 },
      { spell: "Ice Storm", charges: 4, dc: 15 },
    ].filter((cast) => !shipped.includes(cast.spell))
      .map(({ spell, ...options }) => itemCast(spell, options));
    const check = lastChargeCheck();
    foundry.utils.setProperty(check, "overrides.activationCondition", "After spending the last charge; on a 20, the wand melts away (destroy it manually)");
    return [this.#ray(WandOfWinter.RAY, 1, 0), this.#ray(WandOfWinter.RAY_5TH, 2, 1), ...casts, check];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ray of Frost",
      activitiesMatch: [WandOfWinter.RAY, WandOfWinter.RAY_5TH],
      options: { transfer: false, expiry: "sourceStart", description: "Speed reduced by 10 feet until the start of the wand user's next turn." },
      changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-10", 20)],
    }];
  }

  // DDB ships a Ray of Frost item spell with the wand; the fixed attacks replace its cast
  override async cleanup(): Promise<void> {
    const activities = (this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    for (const [id, activity] of Object.entries(activities)) {
      if (activity.type === "cast" && (activity.name ?? "").startsWith(WandOfWinter.RAY)) delete activities[id];
    }
  }

}
