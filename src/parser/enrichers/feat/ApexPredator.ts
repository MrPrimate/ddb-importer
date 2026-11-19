import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Boon of the Wilds, the "Apex Predator" DDB action: 25 Temporary Hit Points on
 * entering Hybrid Form and 10 at the end of each of your turns in it while you have none. The turn
 * end grant depends on the form and on your temporary hit points, so it is a special activation.
 * With AC5e, the attack advantage is an opt-in gated on having no temporary hit points; nothing
 * marks the Hybrid Form itself.
 */
export default class ApexPredator extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enter Hybrid Form",
      activationType: "special",
      activationCondition: "When you enter your Hybrid Form",
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: null, denomination: null, bonus: "25", types: ["temphp"] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Hybrid Form: Turn End",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateHealing: true,
          generateTarget: true,
          generateRange: true,
          generateActivation: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "End of each of your turns in Hybrid Form, if you have no Temporary Hit Points",
          },
          healingPart: DDBEnricherData.basicDamagePart({ number: null, denomination: null, bonus: "10", types: ["temphp"] }),
        },
        overrides: {
          targetType: "self",
          rangeSelf: true,
          noConsumeTargets: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Apex Predator: Advantage",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Apex Predator; description=In Hybrid Form with no Temporary Hit Points; !rollingActor.attributes.hp.temp",
            20,
            "flags.automated-conditions-5e.attack.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you are in your Hybrid Form and have no Temporary Hit Points, you have Advantage on attack rolls.",
        },
      },
    ];
  }

}
