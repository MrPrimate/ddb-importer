import DDBEnricherData from "../../data/DDBEnricherData";
import { actionActivation, activityActivation, activitySave, damagePatch } from "../../data/ActivityShapes";

/**
 * Parasite Patron Larval Regeneration: the parasite you control after death. Burrowing Possession is
 * a Strength or Dexterity save (your choice) against your spell save DC for Piercing damage equal to
 * your Warlock level; a creature still hosting it at the end of its turn takes twice that as Necrotic.
 */
export default class CommandParasite extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Burrowing Possession",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateConsumption: false,
          generateTarget: true,
          generateActivation: true,
          generateSave: true,
          generateDamage: true,
          saveOverride: activitySave({ ability: ["str", "dex"], calculation: "spellcasting" }),
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: `@classes.${this.classIdentifier("Warlock")}.levels`, types: ["piercing"] })],
          activationOverride: actionActivation("The parasite targets a Humanoid within 5 feet"),
        },
        overrides: {
          targetType: "creature",
          targetCount: 1,
          noTemplate: true,
          data: { damage: damagePatch({ onSave: "none" }) },
        },
      },
      {
        init: {
          name: "Burrowed: End of Turn",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateConsumption: false,
          generateTarget: true,
          generateActivation: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: `2 * @classes.${this.classIdentifier("Warlock")}.levels`, types: ["necrotic"] })],
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "The parasite is burrowed inside the creature when its turn ends (it can eject the parasite with a Constitution save as an action)",
          }),
        },
        overrides: {
          targetType: "creature",
          targetCount: 1,
          noTemplate: true,
        },
      },
    ];
  }

}
