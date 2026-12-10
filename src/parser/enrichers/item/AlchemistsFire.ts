import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

export default class AlchemistsFire extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014
      ? DDBEnricherData.ACTIVITY_TYPES.ATTACK
      : DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  // primaryOnly keeps the throw's cost and attack off the parser's turn-start Damage activity
  override get activity(): IDDBActivityData {
    if (this.is2014) {
      return {
        primaryOnly: true,
        addItemConsume: true,
        targetType: "creature",
        data: {
          attack: {
            ability: "dex",
            type: {
              value: "ranged",
              classification: "weapon",
            },
          },
        },
      };
    } else {
      // the srd item's shape: one creature or object within 20 feet, nothing on a success (the
      // parse read "within 20 feet" as a 20-foot radius on the thrower)
      return {
        primaryOnly: true,
        addItemConsume: true,
        activationCondition: "In place of one attack of the Attack action",
        noTemplate: true,
        data: {
          range: { value: "20", units: "ft", special: "", override: true },
          target: {
            override: true,
            prompt: true,
            affects: { count: "1", type: "creatureOrObject", choice: false, special: "You can see" },
            template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
          },
          // an instantaneous throw stamps no expiry on Burning, which lasts until put out
          duration: instantDuration(),
          save: {
            ability: ["dex"],
            dc: {
              calculation: "dex",
              formula: "",
            },
          },
          damage: { onSave: "none" },
        },
      };
    }
  }

  override get additionalActivities(): IDDBAdditionalActivity[] | null {
    if (this.is2014) {
      return [
        {
          init: {
            name: "Extinguish Flames Check",
            type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
          },
          build: {
            generateCheck: true,
            generateConsumption: false,
            checkOverride: {
              associated: [],
              ability: "dex",
              dc: {
                calculation: "",
                formula: "10",
              },
            },
          },
          overrides: {
            noConsumeTargets: true,
          },
        },
      ];
    }
    return null;

  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) {
      return [{
        name: "Alchemist's Fire: Burning",
        options: {
          transfer: false,
          description: "You are on fire, take [[/damage 1d4 fire]] at the start of your turn. You can use an action to distinguish with a [[/check dex 10]].",
        },
      }];
    }

    return [{
      name: "Alchemist's Fire: Burning",
      statuses: ["Burning"],
      options: {
        transfer: false,
        description: "You are &Reference[Burning] take [[/damage 1d4 fire]] at the start of your turn.",
      },
    }];
  }

}
