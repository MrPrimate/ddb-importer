import { DICTIONARY } from "../../../config/_module";
import { utils } from "../../../lib/_module";
import DDBDataUtils from "../../lib/DDBDataUtils";
import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * The Greater Mark feats upgrade the parent mark's intuition die and carry DDB actions of their
 * own (Subdue Animal, Improved Warding, Mark of Inspiration), so the Generic action-to-activity
 * build has to stay on top of the die effect.
 *
 * The official module grants modified copies of the mark's spells instead; here the parts that
 * change a roll or need a use sit on the feat: Improved Healing's min3 on Cure Wounds healing
 * (AC5e) and the once per Long Rest modified castings of Improved Hospitality and Inspired
 * Scribing. Improved Storm's Fly Speed is on Mark of Storm's Gust of Wind (GustOfWind), where it
 * ends with the spell's concentration. The rest (a doubled range, extra targets, a higher spell
 * level) are choices at the casting and stay in the description.
 */
export default class _GreaterMarkOf extends Generic {

  // the parent feat whose `die` scale the Greater Mark raises, where its name is not the Greater
  // Mark's without "Greater "
  static PARENT_NAMES: Record<string, string> = {
    "Greater Aberrant Mark": "Aberrant Dragonmark",
  };

  get parentMarkName(): string {
    return _GreaterMarkOf.PARENT_NAMES[this.name] ?? this.name.replace("Greater ", "").trim();
  }

  // Hospitality and Scribing modify a casting once per Long Rest
  get hasLongRestUse(): boolean {
    return ["Mark of Hospitality", "Mark of Scribing"].includes(this.parentMarkName);
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    switch (this.parentMarkName) {
      case "Mark of Hospitality":
        // the ability is chosen with the feat and DDB records no pick, so one activity each
        return DICTIONARY.actor.abilities.filter((a) => ["int", "wis", "cha"].includes(a.value)).map(({ value: ability, long }) => ({
          init: {
            name: `Improved Hospitality (${utils.capitalize(long)})`,
            type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
          },
          build: {
            generateActivation: true,
            generateTarget: true,
            generateRange: true,
            generateHealing: true,
            generateConsumption: true,
            activationOverride: { type: "special", value: null, condition: "You cast Purify Food and Drink and modify it" },
            targetOverride: { affects: { type: "creature", choice: true, special: "Creatures of your choice within 30 feet" } },
            rangeOverride: { value: "30", units: "ft" },
            healingPart: DDBEnricherData.basicDamagePart({ customFormula: `@prof + @abilities.${ability}.mod`, types: ["temphp"] }),
          },
          overrides: { addItemConsume: true },
        }));
      case "Mark of Scribing":
        return [{
          init: { name: "Inspired Scribing", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
          build: {
            generateActivation: true,
            generateTarget: true,
            generateRange: true,
            generateConsumption: true,
            activationOverride: { type: "special", value: null, condition: "You cast Comprehend Languages and modify it" },
            targetOverride: { affects: { count: "3", type: "ally", choice: true, special: "Willing creatures you can see" } },
            rangeOverride: { value: "30", units: "ft" },
          },
          overrides: { addItemConsume: true },
        }];
      // no default
    }
    return [];
  }

  override get override(): IDDBOverrideData | null {
    if (this.isAction || !this.hasLongRestUse) return null;
    return {
      uses: this._getUsesWithSpent({ type: "feat", name: this.ddbParser.originalName, max: "1", period: "lr" }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const parentName = this.parentMarkName;
    const id = DDBDataUtils.classIdentifierName(parentName);
    const effects: IDDBEffectHint[] = [
      {
        options: {
          transfer: true,
          durationSeconds: undefined,
        },
        data: {
          duration: {
            value: null,
            expiry: null,
            expired: undefined,
          },
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("6", 20, `system.scale.${id}.die.faces`),
        ],
      },
    ];
    if (parentName === "Mark of Healing") {
      effects.push({
        name: "Improved Healing",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "When you cast Cure Wounds, treat any 1 or 2 on a healing die as a 3.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("modifier=min3; isHeal && item.identifier === 'cure-wounds'", 20, "flags.automated-conditions-5e.damage.modifier"),
        ],
      });
    }
    if (parentName === "Mark of Handling") {
      // the text-built Frightened effect (until the start of your next turn) is Subdue Animal's
      // alone, not every benefit's: merge into it rather than adding a second one
      effects.push({
        name: "Subdue Animal: Frightened",
        noCreate: true,
        activityMatch: "Subdue Animal",
      });
    }
    return effects;
  }

}
