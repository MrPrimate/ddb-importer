import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

export default class Entangle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["plants"] }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // a Restrained creature uses its action on a Strength check (2014) or a Strength (Athletics)
    // check (2024) against the spell save DC to free itself
    return [
      {
        init: { name: "Escape Check", type: DDBEnricherData.ACTIVITY_TYPES.CHECK },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateCheck: true,
          generateTarget: false,
          generateRange: false,
          generateConsumption: false,
          noSpellslot: true,
          checkOverride: {
            ability: this.is2014 ? "str" : "",
            associated: this.is2014 ? [] : ["ath"],
            dc: { calculation: "spellcasting", formula: "" },
          },
        },
        overrides: { noeffect: true, noTemplate: true, activationType: "action" },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) {
      return [
        {
          noCreate: true,
          midiOnly: true,
          midiChanges: [
            DDBEnricherData.ChangeHelper.customChange(
              "You can take an action to break free by rolling a Strength Ability Check",
              20,
              "flags.midi-qol.OverTime",
            ),
            DDBEnricherData.ChangeHelper.customChange(
              `turn=end, rollType=check, actionSave=true, saveAbility=str, saveDC=@attributes.spell.dc, label=Restrained by ${this.data.name}`,
              20,
              "flags.midi-qol.OverTime",
            ),
          ],
        },
      ];
    }

    return [
      {
        noCreate: true,
        midiOnly: true,
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            "You can take an action to break free by rolling a Athletics (Strength) Ability Check",
            20,
            "flags.midi-qol.OverTime",
          ),
          DDBEnricherData.ChangeHelper.customChange(
            `turn=end, rollType=check, actionSave=true, saveAbility=ath, saveDC=@attributes.spell.dc, label=Restrained by ${this.data.name}`,
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];

  }

}
