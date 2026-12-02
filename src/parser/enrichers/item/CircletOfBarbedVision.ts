import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, itemActivity, itemUses } from "./_ItemActivities";

/**
 * Circlet of Barbed Vision, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant,
 * Awakened, Exalted, the unsuffixed record carrying the exalted text). Advantage on initiative and
 * Charisma reduced by 2 while worn; removing it deals 4d6 psychic to you. As a reaction after you see
 * an attack roll, +5 to it, once, twice or three times between rests (the item's uses, kept spent
 * across a re-import; with AC5e an opt-in on attack rolls spending one). Awakened: resistance to
 * poison and immunity to Poisoned; exalted: immunity to poison and truesight 60 feet. DDB's
 * awakened record has one use, its unsuffixed record both poison resistance and immunity, and the
 * parse made the reaction the removal damage, so the activities and effects are rebuilt per stage.
 */
export default class CircletOfBarbedVision extends DDBEnricherData {

  get stage(): number {
    return artifactStage(this.ddbParser?.originalName ?? this.name);
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Barbed Insight",
      activationType: "reaction",
      activationCondition: "You make an attack roll: after you see the roll, before the GM says whether it hits, gain a +5 bonus to it",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Remove the Circlet", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        data: {
          damage: { parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "psychic" })] },
          duration: { value: "", units: "inst", special: "", override: true },
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "You remove the circlet: your Charisma score returns to normal" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const poison = this.stage >= 2 ? "Immunity" : "Resistance";
    return [
      {
        name: "Circlet of Barbed Vision",
        changes: [
          helper.advantageInitiativeChange(),
          helper.addChange("-2", 20, "system.abilities.cha.value"),
          ...(this.stage >= 1
            ? [
              this.stage >= 2 ? helper.damageImmunityChange("poison") : helper.damageResistanceChange("poison"),
              helper.conditionImmunityChange("poisoned"),
            ]
            : []),
          ...(this.stage >= 2 ? [helper.upgradeChange("60", 20, "system.attributes.senses.ranges.truesight")] : []),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: [
            "Advantage on initiative rolls; your Charisma score is reduced by 2.",
            ...(this.stage >= 1 ? [`${poison} to poison damage and immunity to the Poisoned condition.`] : []),
            ...(this.stage >= 2 ? ["Truesight out to 60 feet."] : []),
          ].join(" "),
        },
      },
      {
        name: "Circlet of Barbed Vision: Barbed Insight",
        ac5eOnly: true,
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Use your reaction to add 5 to an attack roll after seeing it.",
        },
        ac5eChanges: [
          helper.ac5eChange(
            `bonus=5; optin; usesCount=Item.${helper.SELF_IDENTIFIER}; name=Barbed Insight; description=Your reaction: +5 to this attack roll`,
            20,
            "flags.automated-conditions-5e.attack.bonus",
          ),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, `${this.stage + 1}`, [{ period: "sr", type: "recoverAll", formula: "" }]);
  }

}
