import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";
import { itemActivity, itemUses } from "./_ItemActivities";
import { activityDuration, feetRange, instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Ao Hai's Fang (The Griffon's Saddlebag: Book Two), a monk's +3 sword (DDB's bonus; proficiency and
 * monk weapon by hand). Dragon King's Wrath, once per dawn: a bonus action spending 4 focus points
 * (the Monk's Focus pool by identifier, as Dragonhide Belt) for a 1-minute rage: +1 AC without
 * armor, immunity to Charmed and Frightened, a bonus action attack each turn, and a reaction attack
 * when a creature within 5 feet attacks you. Flurry of Blows with the sword is by hand.
 */
export default class AoHaisFang extends DDBEnricherData {

  static WRATH = "Dragon King's Wrath";

  get weaponAttack(): Partial<I5eActivity> {
    return {
      attack: { ability: "", bonus: "", flat: false, type: { value: "melee", classification: "weapon" } },
      damage: { includeBase: true, parts: [] },
      duration: instantDuration(),
    } as Partial<I5eActivity>;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const melee = {
      rangeOverride: feetRange("5"),
      targetOverride: targetPatch({
        type: "creature",
        count: "1",
        choice: false,
        template: {},
        override: true,
      }) as IDDBActivityBuild["targetOverride"],
    };
    return [
      itemActivity(AoHaisFang.WRATH, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noConsumeTargets: false,
        addItemConsume: true,
        additionalConsumptionTargets: [{ type: "itemUses", target: "feat:monks-focus", value: "4", scaling: { mode: "", formula: "" } }],
        noeffect: false,
        data: {
          duration: activityDuration({ units: "minute", value: "1" }),
        },
      }, {
        activationOverride: { type: "bonus", value: 1, condition: "Spend 4 focus points; ends early if you are knocked unconscious, or as a bonus action" },
      }),
      // only the attuned wielder can rage
      itemActivity("Wrath Attack", DDBEnricherData.ACTIVITY_TYPES.ATTACK, { requireMagic: true, data: this.weaponAttack }, {
        ...melee,
        activationOverride: { type: "bonus", value: 1, condition: "Once on each of your turns while raging" },
      }),
      itemActivity("Wrath Retaliation", DDBEnricherData.ACTIVITY_TYPES.ATTACK, { requireMagic: true, data: this.weaponAttack }, {
        ...melee,
        activationOverride: { type: "reaction", value: 1, condition: "While raging, a creature within 5 feet hits or misses you with an attack: attack it immediately after" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const ac = helper.unsignedAddChange("1", 20, "system.attributes.ac.bonus");
    // null before dnd5e 6.1, which knows the equipped armor only after effects apply
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    const immunities = [helper.conditionImmunityChange("charmed"), helper.conditionImmunityChange("frightened")];
    if (unarmored) {
      ac.conditions = helper.conditions([unarmored]);
      return [
        {
          name: AoHaisFang.WRATH,
          activityMatch: AoHaisFang.WRATH,
          changes: [ac, ...immunities],
          options: {
            transfer: false,
            durationSeconds: 60,
            description: "Dragon-like scales grant +1 AC if you aren't wearing armor, and you can't be Charmed or Frightened.",
          },
        },
      ];
    }
    return [
      {
        name: AoHaisFang.WRATH,
        activityMatch: AoHaisFang.WRATH,
        changes: immunities,
        options: { transfer: false, durationSeconds: 60, description: "You can't be Charmed or Frightened." },
      },
      {
        // without the gate, the scales are a separate effect applied only when unarmored
        name: `${AoHaisFang.WRATH}: Scales`,
        activityMatch: AoHaisFang.WRATH,
        changes: [ac],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Dragon-like scales grant +1 AC. Apply this only if you aren't wearing armor.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

}
