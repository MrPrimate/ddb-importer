import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

export default class Banishment extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    const originalName = this.ddbEnricher.originalActivity?.name ?? "";
    return {
      name: originalName === "" ? "Cast" : originalName,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Banishment Macro",
          type: DDBEnricherData.ACTIVITY_TYPES.DDBMACRO,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          noeffect: true,
          generateConsumption: false,
          generateActivation: true,
          generateDDBMacro: true,
          noSpellslot: true,
          ddbMacroOverride: {
            name: "Banish!",
            function: "ddb.spell.banishment",
            visible: false,
          },
        },
        overrides: {
          activationType: "special",
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Banished",
        statuses: ["Incapacitated"],
        options: {
          durationSeconds: 60,
        },
      },
      {
        noCreate: true,
        midiOnly: true,
        macroChanges: [
          { macroType: "spell", macroName: "banishment.js", priority: 0 },
        ],
      },
    ];
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "spell",
      name: "banishment.js",
    };
  }

}
