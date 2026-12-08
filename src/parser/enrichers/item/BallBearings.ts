import DDBEnricherData from "../data/DDBEnricherData";
import { bagCost, bundleSize, itemFeature } from "./_ItemActivities";

/**
 * Spilling the bag rolls nothing: it places a 10-foot square whose region fires the
 * "Ball Bearings Save" activity against each creature that enters, and that save knocks the
 * creature that fails it Prone. The 2024 bearings are recovered in 10 minutes. DDB counts the
 * bearings by the piece (a bag is 1,000), so a spill spends a bag's worth of the item's own
 * quantity (or what is left of a smaller stack), a second bag in the stack staying for a second
 * spill, and recovering gives a bag back.
 */
export default class BallBearings extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Spill Ball Bearings",
      targetType: "creature",
      activationType: "action",
      addItemConsume: true,
      itemConsumeValue: bagCost(this),
      data: {
        target: {
          override: true,
          affects: {
            type: "creature",
          },
          template: {
            contiguous: false,
            type: "square",
            size: "10",
            units: "ft",
          },
        },
        range: {
          override: true,
          value: "10",
          units: "ft",
        },
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter"],
            enterOn: "movement",
            activityName: "Ball Bearings Save",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const recover = this.is2014
      ? []
      : [itemFeature("Recover Ball Bearings", {
        activationType: "minute",
        activationValue: 10,
        charges: `-${bundleSize(this)}`,
        condition: "Once the bearings are gathered up, delete the spilled area",
      })];
    return [
      {
        init: {
          name: "Ball Bearings Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          saveOverride: { ability: ["dex"], dc: { calculation: "", formula: "10" } },
          activationOverride: {
            type: "special",
            condition: this.is2014
              ? "Enters the area (not needed when moving through at half speed)"
              : "Enters the area for the first time on a turn",
          },
          targetOverride: {
            override: true,
            affects: {
              count: "1",
              type: "creature",
            },
            template: {},
          },
          // the square is placed by "Spill Ball Bearings", so this rolls against whoever entered it
          rangeOverride: {
            override: true,
            value: null,
            units: "self",
            special: "",
          },
        },
      },
      ...recover,
    ];
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        activityMatch: "Ball Bearings Save",
        statuses: ["Prone"],
        options: {
          transfer: false,
        },
      },
    ];
  }

}
