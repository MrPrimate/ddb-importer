import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activitySave, bonusActivation, consumptionPatch, damagePatch, limitedUses, rangePatch, targetPatch } from "../../data/ActivityShapes";

/**
 * Death Coil (World of Warcraft Death Knight and Oath of the Ebon Blade, replacing Lay On Hands): a
 * pool of 1 + Cha mod d8s (minimum one), refilled on a Long Rest. A Bonus Action spends up to the
 * Cha mod (minimum one) dice: a Con save against the Necrotic roll (half on a success), or the roll as
 * healing for an Undead. Improved Death Coil (level 14) adds the Cha mod to the damage on any save
 * and the Death Knight's levels to the healing; it is folded in here when the character has it.
 */
export default class DeathCoil extends DDBEnricherData {

  get hasImprovedDeathCoil(): boolean {
    return this.hasClassFeature({ featureName: "Improved Death Coil" });
  }

  /** The consumption slider's maximum: spend up to your Charisma modifier in uses (at least 1). */
  get #scalingMax(): string {
    return "clamp(max(@abilities.cha.mod, 1), 1, @item.uses.value)";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Death Coil: Damage",
      activationType: "bonus",
      addItemConsume: true,
      addScalingMode: "amount",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "ft", value: "60" }),
        consumption: consumptionPatch({ scaling: this.#scalingMax }),
        save: activitySave({
          ability: ["con"],
          calculation: "cha",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 8,
              types: ["necrotic"],
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [
      {
        init: {
          name: "Death Coil: Heal Undead",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateHealing: true,
          generateConsumption: true,
          activationOverride: bonusActivation(),
          rangeOverride: rangePatch({ units: "ft", value: "60" }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            override: true,
          }),
          healingPart: DDBEnricherData.basicDamagePart({
            number: 1,
            denomination: 8,
            bonus: this.hasImprovedDeathCoil ? `@classes.${this.classIdentifier("Paladin")}.levels` : "",
            types: ["healing"],
            scalingMode: "whole",
            scalingNumber: 1,
          }),
        },
        overrides: {
          addItemConsume: true,
          addScalingMode: "amount",
          data: {
            consumption: consumptionPatch({ scaling: this.#scalingMax }),
          },
        },
      },
    ];
    if (this.hasImprovedDeathCoil) {
      activities.push({
        init: {
          name: "Improved Death Coil: Extra Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateDamage: true,
          generateConsumption: false,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "You deal damage with Death Coil",
          }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            override: true,
          }),
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "max(@abilities.cha.mod, 1)",
              types: ["necrotic"],
            }),
          ],
        },
      });
    }
    return activities;
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "max(1 + @abilities.cha.mod, 1)",
        spent: null,
        period: "lr",
      }),
    };
  }

}
