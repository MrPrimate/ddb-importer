import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { activityTemplate, selfRange } from "../data/ActivityShapes";

/**
 * Saber of Unity (Humblewood Tales; the Rapier and Scimitar records by NAME_HINTS): DDB's +2. While you
 * wield it you and allies within 10 feet are immune to the Frightened condition: with Aura Effects an
 * aura that includes you, otherwise an immunity of your own with the allies' by hand. A Critical Hit
 * against a larger foe gives you and allies within 10 feet 2d10 Temporary Hit Points.
 */
export default class SaberOfUnity extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Rally", DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["temphp"] }), {
        condition: "You score a Critical Hit with the sword against a foe at least one size larger than you: you and all allies within 10 feet of you gain the Temporary Hit Points",
        template: activityTemplate({ type: "radius", size: "10" }),
        range: selfRange(),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const immunity = [DDBEnricherData.ChangeHelper.conditionImmunityChange("frightened")];
    return [
      {
        name: "Saber of Unity: Courage",
        auraeffectsNever: true,
        changes: immunity,
        options: { transfer: true, durationSeconds: null, expiry: null, description: "You are immune to the Frightened condition while you wield the sword, as are allies within 10 feet of you." },
      },
      {
        name: "Saber of Unity: Courage",
        auraeffectsOnly: true,
        changes: immunity,
        options: { transfer: true, durationSeconds: null, expiry: null, description: "You and allies within 10 feet of you are immune to the Frightened condition while you wield the sword." },
        daeStackable: "noneNameOnly",
        auraeffects: {
          applyToSelf: true,
          bestFormula: "",
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: true,
          distanceFormula: "10",
          disposition: 1,
          evaluatePreApply: true,
          overrideName: "",
          script: "",
        },
      },
    ];
  }

}
