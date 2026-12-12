import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class AuraOfConquest extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Damage",
      noeffect: true,
      targetType: "enemy",
      data: {
        sort: 2,
        range: rangePatch({
          value: `@scale.${this.subclassIdentifier("Oath of Conquest")}.aura-of-conquest`,
          units: "ft",
        }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `floor(@classes.${this.classIdentifier("Paladin")}.levels / 2)`,
              types: ["psychic"],
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          ddbimporter: {
            // the aura-of-conquest scale is the aura's radius; without this the character import
            // (CharacterFeatureFactory._setLevelScales) swaps it in as the damage formula
            skipScale: true,
          },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Place Aura",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateConsumption: false,
          activationOverride: specialActivation("While the aura is active"),
          targetOverride: targetPatch({
            type: "enemy",
            template: templatePatch({ contiguous: false, type: "radius", size: `@scale.${this.subclassIdentifier("Oath of Conquest")}.aura-of-conquest`, units: "ft" }),
            override: true,
          }),
        },
        overrides: {
          data: {
            sort: 0,
            behaviors: [
              DDBEnricherData.BehaviorHelper.applyEffect({
                effects: "Aura of Conquest",
                auraeffectsNever: true,
              }),
              DDBEnricherData.BehaviorHelper.activity({
                events: ["tokenTurnStart"],
                activityName: "Damage",
              }),
            ],
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Aura of Conquest",
        standalone: true,
        auraeffectsNever: true,
        options: {
          description: "In the Aura of Conquest: a creature frightened of the paladin has speed 0 and takes psychic damage equal to half the paladin's level at the start of its turns (ignore the fired damage card for creatures that are not frightened).",
        },
      },
      {
        name: "Aura of Conquest",
        auraeffectsOnly: true,
        daeStackable: "none",
        auraeffects: {
          applyToSelf: false,
          bestFormula: "",
          canStack: false,
          collisionTypes: ["move"],
          combatOnly: false,
          disableOnHidden: true,
          distanceFormula: `@scale.${this.subclassIdentifier("Oath of Conquest")}.aura-of-conquest`,
          disposition: -1,
          evaluatePreApply: true,
          overrideName: "",
        },
        options: {
          transfer: true,
        },
      },
    ];
  }

}
