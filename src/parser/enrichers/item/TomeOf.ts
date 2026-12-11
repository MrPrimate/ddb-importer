import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

export default abstract class TomeOf extends DDBEnricherData {

  abstract effectData: {
    name: string;
    ability: string;
  };

  /** The score's ceiling while the tome applies. */
  get maximum(): number {
    return this.is2014 ? 22 : 30;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Read Tome",
      addItemConsume: true,
      targetType: "self",
      activationType: "special",
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addConsumptionScalingMax: "@item.uses.value",
    };
  }

  override get effects(): IDDBEffectHint[] {
    const effectData = this.effectData;

    return [
      {
        noCreate: true,
        name: effectData.name,
        changesOverwrite: true,
        ...(this.is2014
          ? { options: { description: "The score and its maximum increase by 2. It sets the maximum to 22: raise it by hand if yours was already above 20." } }
          : {}),
        // 2014 raises the maximum with the score, so the score add has no ceiling of its own (a score already at 22
        // reaches 24); 2024 lets the score reach 30. The maximum is an upgrade, as an add would read 2 on an actor
        // with no stored maximum; the score add runs before a floored penalty (2) and an item that sets the score (3).
        changes: [
          this.is2014
            ? DDBEnricherData.ChangeHelper.addChange("2", 1, `system.abilities.${effectData.ability}.value`)
            : DDBEnricherData.ChangeHelper.clampedAddChange("2", this.maximum, 1, `system.abilities.${effectData.ability}.value`),
          DDBEnricherData.ChangeHelper.upgradeChange(`${this.maximum}`, 3, `system.abilities.${effectData.ability}.max`),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      retainResourceConsumption: true,
      retainUseSpent: true,
      uses: limitedUses({
        max: "48",
        spent: null,
        autoDestroy: false,
      }),
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbTomeOf">
<p><strong>Implementation Details</strong></p>
<p>Track your reading time with the uses on this feature. When the item is equipped it will apply the bonus, this is to match the DDB implementation.</p>
</section>`,
    };
  }

}
