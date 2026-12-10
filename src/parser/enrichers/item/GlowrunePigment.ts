import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, itemActivity, usedUpItemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Glowrune Pigment (Bigby Presents: Glory of the Giants): 1d4 + 2 paint pots, one per rune: a
 * consumable whose uses are the pots, taken at their most (6), gone with the last one. Spend 10 minutes painting a rune on yourself or another creature, lasting 8 hours (or
 * until it wipes it away as an action; one rune at a time): Journey (ignores difficult terrain),
 * Light (darkvision 30 feet, or 30 feet more), Mountain (immune to Prone, Advantage on Strength and
 * Constitution saves), Shield (Advantage on Dexterity saves against effects that deal damage: an
 * AC5e opt-in) and Life (10 temporary hit points, its own activity, and Advantage on death saves).
 */
export default class GlowrunePigment extends DDBEnricherData {

  static PAINT = "Paint a Rune";

  static LIFE = "Paint a Rune: Life";

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  get paintData(): IDDBActivityData {
    return {
      activationType: "minute",
      activationValue: 10,
      activationCondition: "Use one paint pot; a creature benefits from only one painted rune at a time",
      targetType: "creature",
      targetCount: "1",
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "8" }),
      },
    };
  }

  override get activity(): IDDBActivityData {
    return { name: GlowrunePigment.PAINT, ...this.paintData };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const paint = this.paintData;
    return [
      itemActivity(GlowrunePigment.LIFE, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        ...paint,
        noeffect: false,
        data: {
          ...paint.data,
          healing: DDBEnricherData.basicDamagePart({ bonus: "10", types: ["temphp"] }),
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "6");
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const rune = (name: string, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name: `Glowrune: ${name} Rune`,
      activityMatch: GlowrunePigment.PAINT,
      options: { transfer: false, durationSeconds: 28800, description: `${description} Lasts 8 hours or until the creature uses its action to wipe the rune away.` },
      ...extra,
    });
    return [
      rune("Journey", "Difficult terrain doesn't cost extra movement.", {
        changes: [helper.unsignedAddChange("all", 20, "system.attributes.movement.ignoredDifficultTerrain")],
      }),
      rune("Light", "Darkvision to 30 feet, or 30 feet more if the creature already has it.", {
        changes: [helper.unsignedAddChange("30", 20, "system.attributes.senses.ranges.darkvision")],
      }),
      rune("Mountain", "Immune to being knocked Prone; Advantage on Strength and Constitution saving throws.", {
        changes: [
          helper.conditionImmunityChange("prone"),
          helper.advantageAbilitySaveChange("str"),
          helper.advantageAbilitySaveChange("con"),
        ],
      }),
      rune("Shield", "Advantage on Dexterity saving throws against effects that deal damage.", {
        ac5eChanges: [
          helper.ac5eChange("optin; ability.dex; name=Shield Rune; description=A Dexterity saving throw against an effect that deals damage", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
      }),
      {
        name: "Glowrune: Life Rune",
        activityMatch: GlowrunePigment.LIFE,
        changes: [helper.advantageDeathSaveChange()],
        options: { transfer: false, durationSeconds: 28800, description: "Advantage on death saving throws. Lasts 8 hours or until the creature uses its action to wipe the rune away." },
      },
    ];
  }

}
