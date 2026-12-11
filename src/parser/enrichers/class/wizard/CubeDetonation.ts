import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activitySave, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Materializer Minor Creation: a detonated Cube makes creatures within 10 feet save (Dexterity, spell
 * save DC) against 1d6 + half Wizard level Force, half on a success. Expending a level 1+ spell slot
 * restores detonations equal to the slot's level: the slot scales by level, and dnd5e grows the
 * negative use cost by one per step.
 */
export default class CubeDetonation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      addItemConsume: true,
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
        save: activitySave({
          ability: ["dex"],
          calculation: "spellcasting",
        }),
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: `floor(@classes.${this.classIdentifier("Wizard")}.levels / 2)`, types: ["force"] })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Restore Detonations",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "Expend a level 1+ spell slot (no action required)",
          }),
        },
        overrides: {
          targetSelf: true,
          rangeSelf: true,
          noTemplate: true,
          addItemConsume: true,
          itemConsumeValue: "-1",
          addScalingMode: "amount",
          addConsumptionScalingMax: "9",
          additionalConsumptionTargets: [
            {
              type: "spellSlots",
              value: "1",
              target: "1",
              scaling: { mode: "level" },
            },
          ],
        },
      },
    ];
  }

}
