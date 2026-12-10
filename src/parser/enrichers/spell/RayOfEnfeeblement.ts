import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

export default class RayOfEnfeeblement extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.ATTACK : DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Enfeebled",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateSave: true,
          generateTarget: true,
          noSpellslot: true,
          targetOverride: {
            affects: {
              type: "creature",
            },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) {
      return [
        {
          name: "Enfeebled",
          activityMatch: "Cast",
          options: {
            description: this.ddbParser?.ddbDefinition?.description ?? "",
          },
          midiChanges: [
            DDBEnricherData.ChangeHelper.overrideChange(
              `label=${this.data.name} (End of Turn),turn=end,saveDC=@attributes.spell.dc,saveAbility=con,savingThrow=true,saveMagic=true,killAnim=true`,
              20,
              "flags.midi-qol.OverTime",
            ),
          ],
          // macro needs updating to activities based damaged halfing
          // macroChanges: [
          //   { macroType: "spell", macroName: "rayofEnfeeblement.js" },
          // ],
        },
      ];
    } else {
      return [
        {
          name: "Briefly Enfeebled",
          activityMatch: "Cast",
          options: {
            expiry: "sourceStart",
            description: this.ddbParser?.ddbDefinition?.description ?? "",
          },
          daeSpecialDurations: ["1Attack"],
        },
        {
          name: "Enfeebled",
          activityMatch: "Cast",
          options: {
            durationSeconds: 60,
            description: this.ddbParser?.ddbDefinition?.description ?? "",
          },
          changes: [
            DDBEnricherData.ChangeHelper.unsignedAddChange("-1d8", 20, "system.rolls.damage.mwak.bonus"),
            DDBEnricherData.ChangeHelper.unsignedAddChange("-1d8", 20, "system.rolls.damage.rwak.bonus"),
            DDBEnricherData.ChangeHelper.unsignedAddChange("-1d8", 20, "system.rolls.damage.msak.bonus"),
            DDBEnricherData.ChangeHelper.unsignedAddChange("-1d8", 20, "system.rolls.damage.rsak.bonus"),
          ],
          midiChanges: [
            DDBEnricherData.ChangeHelper.overrideChange(
              `label=${this.data.name} (End of Turn),turn=end,saveDC=@attributes.spell.dc,saveAbility=con,savingThrow=true,saveMagic=true,killAnim=true`,
              20,
              "flags.midi-qol.OverTime",
            ),
          ],
        },
      ];
    }

  }

  // macro needs updating to activities based damaged halfing
  // get itemMacro(): IDDBItemMacro {
  //   if (this.is2014) {
  //     return {
  //       type: "spell",
  //       name: "rayofEnfeeblement.js",
  //     };
  //   }
  //   return null;
  // }

}
