import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, dropAutoChanges, itemCast, itemFeature, optinSkillAdvantage, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";
import { activityRange, attackPatch, damagePatch, limitedUses, selfEnchant } from "../data/ActivityShapes";

/**
 * Infiltrator's Key, a Vestige of Divergence (Explorer's Guide to Wildemount; Dormant, Awakened,
 * Exalted, the unsuffixed record carrying the exalted text). Dormant: it works as thieves' tools for
 * opening locks, with proficiency (DDB's effect) and Advantage on checks to open locks, and
 * Advantage on Stealth checks to move silently. Awakened: a bonus action turns it into a +1 magic
 * dagger that returns after a ranged attack, and alter self, invisibility, knock and pass without
 * trace each once per dawn. Exalted: once per dawn a bonus action opens a passage up to 10 by 10 feet
 * through a surface up to 5 feet thick, and dimension door, gaseous form and mislead each once per
 * dawn.
 */
export default class InfiltratorsKey extends DDBEnricherData {

  static AWAKENED_SPELLS = ["Alter Self", "Invisibility", "Knock", "Pass without Trace"];

  static EXALTED_SPELLS = ["Dimension Door", "Gaseous Form", "Mislead"];

  get stage(): number {
    return artifactStage(this.ddbName);
  }

  get spells(): string[] {
    return [
      ...(this.stage >= 1 ? InfiltratorsKey.AWAKENED_SPELLS : []),
      ...(this.stage >= 2 ? InfiltratorsKey.EXALTED_SPELLS : []),
    ];
  }

  // awakened and exalted keys are weapons: an improvised key whose Transform self-enchantment makes
  // it the +1 dagger, so dnd5e handles finesse, thrown range and proficiency natively
  override get documentStub(): IDDBDocumentStub | null {
    if (this.stage < 1) return null;
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "improv", baseItem: "" },
    };
  }

  override get type(): IDDBActivityType | null {
    if (this.stage < 1) return null;
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    if (this.stage < 1) return {};
    return {
      noConsumeTargets: true,
      allowCritical: true,
      data: {
        attack: attackPatch({ type: "melee", classification: "weapon" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stage < 1) return [];
    const shipped = shippedItemSpellNames(this);
    return [
      {
        init: { name: "Transform", type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "bonus",
          activationCondition: "While holding the key: it becomes a magic dagger, or a key again",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: selfEnchant(),
          },
        },
      },
      ...(this.stage >= 2
        ? [itemFeature("Magical Opening", {
          activationType: "bonus",
          condition: "Touch the key to a floor, wall, or ceiling no more than 5 feet thick: an opening up to 10 feet long and wide, lasting until the key passes through it",
          period: "dawn",
          range: activityRange({ units: "touch", value: "" }),
        })]
        : []),
      ...this.spells
        .filter((spell) => !shipped.includes(spell))
        .map((spell) => itemCast(spell, { perPeriod: "dawn" })),
    ];
  }

  // the parser reads the opening's "until the next dawn" as an item use; each property has its own.
  // DDB gives the unsuffixed record unconditional Stealth Advantage, rebuilt as Muffled Steps
  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      uses: limitedUses({ max: "" }),
      ...(this.stage >= 1
        ? {
          data: {
            system: {
              damage: {
                base: { number: 1, denomination: 4, types: ["bludgeoning"], bonus: "", custom: { enabled: false, formula: "" }, scaling: { number: 1 } },
              },
              range: { value: null, long: null, reach: 5, units: "ft" },
              magicalBonus: null,
              mastery: "",
            },
          },
        }
        : {}),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.skills.ste.roll.mode"]);
      },
    };
  }

  override async cleanup(): Promise<void> {
    if (this.stage < 1) return;
    setItemCastUses(this.data as { system?: { activities?: Record<string, I5eActivity> } }, { limited: this.spells, period: "dawn" });
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const daggerForm: IDDBEffectHint[] = this.stage >= 1
      ? [{
        name: "Dagger Form",
        type: "enchant",
        activityMatch: "Transform",
        changes: [
          helper.overrideChange("{} (Dagger)", 20, "name"),
          helper.overrideChange("Revert to Key", 20, "activities[enchant].name"),
          helper.overrideChange("simpleM", 20, "system.type.value"),
          helper.overrideChange("dagger", 20, "system.type.baseItem"),
          helper.overrideChange("nick", 20, "system.mastery"),
          helper.overrideChange("1", 20, "system.magicalBonus"),
          helper.unsignedAddChange("-bludgeoning", 20, "system.damage.base.types"),
          helper.unsignedAddChange("piercing", 20, "system.damage.base.types"),
          ...["mgc", "fin", "lgt", "thr", "ret"].map((property) => helper.unsignedAddChange(property, 20, "system.properties")),
          helper.overrideChange("20", 20, "system.range.value"),
          helper.overrideChange("60", 20, "system.range.long"),
        ],
      }]
      : [];
    return [
      ...daggerForm,
      {
        name: "Infiltrator's Key: Locks",
        changes: [
          DDBEnricherData.ChangeHelper.rollModeChange("system.tools.thief.roll.mode", DDBEnricherData.ChangeHelper.ADVANTAGE),
        ],
        options: {
          transfer: true,
          disabled: true,
          description: "When using the key as thieves' tools, you have Advantage on ability checks made to open locks. Enable this effect for a check to open a lock.",
        },
      },
      ...optinSkillAdvantage(
        "Infiltrator's Key: Muffled Steps",
        "ste",
        "Stealth check to move silently",
        "While holding the key, your steps are muffled, giving you Advantage on Dexterity (Stealth) checks made to move silently.",
      ),
    ];
  }

}
