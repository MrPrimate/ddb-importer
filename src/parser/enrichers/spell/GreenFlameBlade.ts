import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

export default class GreenFlameBlade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.useMidiAutomations ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast Spell (Automation)",
      targetType: "creature",
      overrideTemplate: true,
      overrideRange: true,
      noTemplate: true,
      data: {
        range: rangePatch({ units: "ft", value: "5", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Secondary Target Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              bonus: "@mod",
              types: ["fire"],
              scalingMode: "whole",
              scalingFormula: "1d8",
            }),
          ],
        },
      },
      {
        init: {
          name: "Main Weapon Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: false,
          damageParts: [
            // no dice before 5th level, then 1d8 per cantrip tier, as Booming Blade
            DDBEnricherData.basicDamagePart({
              types: ["fire"],
              scalingMode: "whole",
              scalingFormula: "1d8",
            }),
          ],
        },
        overrides: {
          data: {
            damage: {
              critical: {
                allow: true,
              },
            },
            // no extra damage before 5th level; dnd5e reads a cantrip's visibility level from the
            // character level (details.level)
            visibility: { level: { min: 5, max: null } },
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        "system.range": {
          value: "5",
          units: "ft",
        },
        "system.target.template": {
          size: "",
          type: "",
        },
      },
    };
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "spell",
      name: "greenFlameBlade.js",
    };
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag {
    return {
      type: "spell",
      name: "greenFlameBlade.js",
      triggerPoints: ["postActiveEffects"],
    };
  }

}
