import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, durationPatch, rangePatch, specialActivation, targetPatch, templatePatch, usesPatch } from "../data/ActivityShapes";

export default class DelayedBlastFireball extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Create Bead",
      addItemConsume: true,
      itemConsumeValue: "@item.uses.value",
      targetType: "space",
      data: {
        img: "systems/dnd5e/icons/svg/damage/force.svg",
        target: targetPatch({
          template: templatePatch({ contiguous: false, type: "sphere", size: "1", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Touch Bead",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateDuration: true,
          noSpellslot: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          activationOverride: specialActivation(),
        },
        overrides: {
          targetType: "creature",
          noTemplate: true,
          overrideTarget: true,
          data: {
            img: "systems/dnd5e/icons/svg/trait-skills.svg",
            range: rangePatch({ units: "any", override: true }),
            save: activitySave({
              ability: ["dex"],
              calculation: "spellcasting",
            }),
          },
        },
      },
      {
        init: {
          name: "Increase Turn Counter",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateDuration: true,
          generateActivation: true,
          noSpellslot: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          activationOverride: specialActivation(),
        },
        overrides: {
          addItemConsume: true,
          itemConsumeValue: "-1",
          targetType: "",
          noTemplate: true,
          overrideTarget: true,
          data: {
            img: "systems/dnd5e/icons/svg/scale-value.svg",
            duration: durationPatch({ units: "inst", override: true }),
          },
        },
      },
      {
        init: {
          name: "Explosion",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDamage: true,
          generateSave: true,
          generateActivation: true,
          generateDuration: true,
          noSpellslot: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          activationOverride: specialActivation(),
        },
        overrides: {
          data: {
            img: "icons/magic/fire/projectile-fireball-smoke-strong-orange.webp",
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 12,
                  denomination: 6,
                  bonus: "(@item.uses.value)d6",
                  types: ["fire"],
                }),
              ],
            }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbFormOfTheBeast">
<p><strong>Implementation Details</strong></p>
    <p>The uses value of this spell tracks the rounds that have passed since the casting.</p>
    <p>The <strong>Increase Turn Counter</strong> activity will increase that value by 1.</p>
    <p>The <strong>Explosion</strong> activity calculates the total damage based on the  uses.</p>
</section>`,
      uses: usesPatch({ spent: null, max: "10" }),
    };
  }

}
