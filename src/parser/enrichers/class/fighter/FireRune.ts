import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch } from "../../data/ActivityShapes";

export default class FireRune extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Invoke Rune",
      targetType: "creature",
      activationType: "special",
      addItemConsume: true,
      activationCondition: "You hit a creature",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 6,
              types: ["fire"],
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Save vs Constrained",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateConsumption: false,
          generateDamage: false,
          generateTarget: true,
        },
        overrides: {
          targetType: "creature",
          activationType: "special",
          // a rune's save DC is 8 + proficiency bonus + Constitution modifier, not the spell DC
          data: {
            save: activitySave({
              ability: ["str"],
              calculation: "con",
            }),
          },
        },
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        activityMatch: "Save vs Constrained",
        name: "Fire Rune: Restrained",
        options: {
          durationSeconds: 60,
        },
        // noCreate: true,
        statuses: ["Restrained"],
      },
      {
        noCreate: true,
        activityMatch: "Save vs Constrained",
        midiOnly: true,
        midiChanges: [
          DDBEnricherData.ChangeHelper.customChange(
            "label=Fire Rune (Start of Turn Damage),turn=start,savingThrow=false,damageRoll=2d6,damageType=fire,killAnim=true",
            20,
            "flags.midi-qol.OverTime",
          ),
          DDBEnricherData.ChangeHelper.customChange(
            "label=Fire Rune (End of Turn Save),turn=end,saveDC=8 + @prof + @abilities.con.mod,saveAbility=str,savingThrow=true,saveMagic=true,saveRemove=true,killAnim=true",
            20,
            "flags.midi-qol.OverTime",
          ),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = this._getUsesWithSpent({
      name: "Fire Rune",
      type: "class",
      max: `@scale.${this.subclassIdentifier("Rune Knight")}.rune-uses`,
    });
    return {
      uses,
    };
  }

}
