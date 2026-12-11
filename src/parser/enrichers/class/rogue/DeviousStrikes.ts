import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, durationPatch, targetPatch } from "../../data/ActivityShapes";

export default class DeviousStrikes extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Daze",
      targetType: "creature",
      activationType: "special",
      activationCondition: "Dealing Sneak Attack damage",
      data: {
        save: activitySave({
          ability: ["con"],
          calculation: "dex",
        }),
        duration: durationPatch({ units: "inst" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Knock Out",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: false,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          activationOverride: {
            type: "special",
            condition: "Dealing Sneak Attack damage",
          },
          saveOverride: activitySave({
            ability: ["con"],
            calculation: "dex",
          }),
          targetOverride: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
          }),
        },
      },
      {
        init: {
          name: "Obscure",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: false,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", value: "" }),
          activationOverride: {
            type: "special",
            condition: "Dealing Sneak Attack damage",
          },
          saveOverride: activitySave({
            ability: ["dex"],
            calculation: "dex",
          }),
          targetOverride: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
          }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Knocked Out",
        options: {
          durationSeconds: 60,
        },
        statuses: ["Unconscious"],
        activityMatch: "Knock Out",
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            "label=Devious Strikes: Knock Out (End of Turn Save),turn=end,saveDC=@abilities.dex.dc,saveAbility=con,savingThrow=true,saveRemove=true,killAnim=true",
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
      {
        name: "Dazed",
        options: {
          expiry: "targetEnd",
          description: "On its next turn, the creature can do only one of the following: move or take an action or a Bonus Action.",
        },
        activityMatch: "Daze",
      },
      {
        name: "Blinded",
        options: {
          expiry: "targetEnd",
          description: "Blinded until the end of its next turn.",
        },
        statuses: ["Blinded"],
        activityMatch: "Obscure",
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }
}
