import DDBEnricherData from "../../data/DDBEnricherData";
import { runesFor, type TRune } from "./_Runes";
import { activityActivation, activitySave, reactionActivation, targetPatch, templatePatch, usesPatch } from "../../data/ActivityShapes";

/**
 * Runic Mastery (Oath of the Ebon Blade, World of Warcraft Death Knight): once per Long Rest, the
 * inscribed rune's power: Blood is a Reaction reducing an ally's damage by the Paladin levels (the
 * paladin then loses as many Hit Points), Frost replaces an attack with a 30 ft Cone Dex save for
 * 8d6 Cold, Unholy makes a Summon Undead casting concentration free (described only).
 */
export default class RunicMastery extends DDBEnricherData {

  get runes(): TRune[] {
    return runesFor({
      names: [
        ...(this.ddbParser._chosen ?? []).map((choice) => choice.label),
        this.data.name,
        this.ddbParser.originalName,
      ],
      html: this.ddbParser.ddbDefinition?.description,
      subclassName: this.ddbParser.subKlass,
    });
  }

  get levels(): string {
    return `@classes.${this.classIdentifier("Paladin")}.levels`;
  }

  // every option is its own activity, so the feature builds no default one
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  #activities(rune: TRune): IDDBAdditionalActivity[] {
    const overrides = { addItemConsume: true };
    if (rune === "Blood") {
      return [
        {
          init: { name: "Runic Mastery: Blood", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
          build: {
            generateActivation: true,
            generateTarget: true,
            generateConsumption: false,
            activationOverride: reactionActivation(`A creature hits another creature you can see within 10 feet of you; reduce its damage by your levels`),
            targetOverride: targetPatch({ type: "ally", count: "1", override: true }),
          },
          overrides,
        },
        {
          init: { name: "Runic Mastery: Blood (Hit Points Lost)", type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
          build: {
            generateActivation: true,
            generateTarget: true,
            generateDamage: true,
            generateConsumption: false,
            activationOverride: activityActivation({
              type: "special",
              value: 1,
              condition: "After the Blood reaction",
            }),
            targetOverride: targetPatch({ type: "self", override: true }),
            damageParts: [DDBEnricherData.basicDamagePart({ customFormula: this.levels, types: [] })],
          },
        },
      ];
    } else if (rune === "Frost") {
      return [
        {
          init: { name: "Runic Mastery: Frost", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
          build: {
            generateActivation: true,
            generateTarget: true,
            generateDamage: true,
            generateSave: true,
            generateConsumption: false,
            activationOverride: activityActivation({
              type: "special",
              value: 1,
              condition: "Replace one attack of the Attack action",
            }),
            targetOverride: targetPatch({
              type: "creature",
              template: templatePatch({ contiguous: false, type: "cone", size: "30", units: "ft" }),
              override: true,
            }),
            saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
            onSave: "half",
            damageParts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, types: ["cold"] })],
          },
          overrides,
        },
      ];
    }
    return [
      {
        init: { name: "Runic Mastery: Unholy", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateConsumption: false,
          activationOverride: activityActivation({ type: "special", value: 1, condition: "You cast Summon Undead" }),
          targetOverride: targetPatch({ type: "self", override: true }),
        },
        overrides,
      },
    ];
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.runes.flatMap((rune) => this.#activities(rune));
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({
        max: "1",
        recovery: [{ period: "lr", type: "recoverAll", formula: "" }],
      }),
    };
  }

}
