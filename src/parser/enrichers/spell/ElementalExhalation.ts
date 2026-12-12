import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

export default class ElementalExhalation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  _damagePart(type: string) {
    return DDBEnricherData.basicDamagePart({
      number: 5,
      denomination: 6,
      types: [type],
      scalingMode: "whole",
      scalingNumber: 1,
    });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Air",
      targetType: "creature",
      activationType: "action",
      data: {
        damage: damagePatch({
          parts: [
            this._damagePart("thunder"),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          id: "ddbEEColdfire012",
          name: "Coldfire",
          data: {
            damage: damagePatch({
              parts: [
                this._damagePart("cold"),
              ],
            }),
          },
        },
      },
      {
        duplicate: true,
        overrides: {
          id: "ddbEEEarth012345",
          name: "Earth",
          data: {
            damage: damagePatch({
              parts: [
                this._damagePart("bludgeoning"),
              ],
            }),
          },
        },
      },
      {
        duplicate: true,
        overrides: {
          id: "ddbEEFire0123456",
          name: "Fire",
          data: {
            damage: damagePatch({
              parts: [
                this._damagePart("fire"),
              ],
            }),
          },
        },
      },
      {
        duplicate: true,
        overrides: {
          id: "ddbEEWater012345",
          name: "Water",
          data: {
            damage: damagePatch({
              parts: [
                this._damagePart("acid"),
              ],
            }),
          },
        },
      },
      {
        init: {
          name: "Engulfed Fire Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        overrides: {
          activationType: "special",
          noConsumeTargets: true,
          noSpellslot: true,
          targetType: "creature",
          data: {
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 2,
                  denomination: 6,
                  types: ["fire"],
                  scalingMode: "none",
                  scalingNumber: null,
                }),
              ],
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
        name: "Coldfire Fear",
        statuses: ["Frightened"],
        options: {
          expiry: "sourceStart",
          description: "You are Frightened until the start of the caster's next turn.",
        },
        activityMatch: "Coldfire",
      },
      {
        name: "Earth Slowed",
        options: {
          expiry: "targetEnd",
          description: "Your Speed is 0 until the end of your next turn.",
        },
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0")],
        activityMatch: "Earth",
      },
      {
        name: "Fire Engulfed",
        options: {
          expiry: "targetEnd",
          description: "You are engulfed in flames and take 2d6 Fire damage at the end of your next turn. As an action, you can put the fire out by giving yourself the Prone condition and rolling on the ground; dousing, submerging or suffocating it also puts it out.",
        },
        activityMatch: "Fire",
      },
      {
        name: "Knocked Prone",
        statuses: ["Prone"],
        options: {
          expiry: null,
        },
        activityMatch: "Water",
      },
    ];
  }

}
