import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty, itemUses } from "./_ItemActivities";
import { activityActivation, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Bloodmire Rod of the Witch Doctor (The Griffon's Saddlebag: Book Two): 6 charges, regaining
 * 1d4 + 2 at dusk. An action and a charge tether a creature within 30 feet for 1 minute, one of each
 * kind at a time. Empowering: it regains 2d10 hit points and its first melee weapon hit each turn
 * deals an extra 1d10 of the weapon's type; a bonus action and a charge surge another 2d10. Withering:
 * a Constitution save against your spell save DC, 2d10 necrotic (half and the tether ends on a
 * success), then a bonus action deals 1d10 necrotic each turn.
 */
export default class BloodmireRodOfTheWitchDoctor extends DDBEnricherData {

  static EMPOWER = "Empowering Tether";

  static tetherHeal(name: string, activationType: TActivationCost, condition: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      addItemConsume: true,
      itemConsumeValue: "1",
      noConsumeTargets: false,
      noeffect: name !== BloodmireRodOfTheWitchDoctor.EMPOWER,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["healing"] }),
        duration: name === BloodmireRodOfTheWitchDoctor.EMPOWER
          ? { value: "1", units: "minute", special: "", override: true }
          : instantDuration(),
      },
    }, {
      activationOverride: activityActivation({ type: activationType, value: 1, condition }),
      rangeOverride: feetRange("30"),
      targetOverride: targetPatch({
        type: "creature",
        count: "1",
        choice: false,
        template: templatePatch(),
        override: true,
      }),
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      BloodmireRodOfTheWitchDoctor.tetherHeal(
        BloodmireRodOfTheWitchDoctor.EMPOWER,
        "action",
        "A brilliant white tether to a creature you can see; ends after 1 minute, if you sever it (no action) or it moves out of range",
      ),
      BloodmireRodOfTheWitchDoctor.tetherHeal(
        "Healing Surge",
        "bonus",
        "On a later turn while you maintain the Empowering Tether",
      ),
      itemProperty("Withering Tether", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], calculation: "spellcasting" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["necrotic"] })],
        onSave: "half",
        activationType: "action",
        condition: "A sickly red tether to a creature you can see; on a success it ends immediately",
        range: feetRange("30"),
        charges: "1",
        noeffect: true,
      }),
      itemProperty("Withering Pulse", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["necrotic"] })],
        activationType: "bonus",
        condition: "On a later turn while you maintain the Withering Tether",
        range: feetRange("30"),
        noeffect: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Empowering Tether",
        activityMatch: BloodmireRodOfTheWitchDoctor.EMPOWER,
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "While tethered, the first time on each of its turns that it hits a target with a melee weapon attack, it deals an extra 1d10 damage of the weapon's type.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dusk", type: "formula", formula: "1d4 + 2" }]);
  }

}
