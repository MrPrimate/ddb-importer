import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacer, regionTrigger } from "../data/RegionBuilders";
import { activitySave, damagePatch, rangePatch, specialActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The parser's single save is the once-a-day ray action, reshaped here into the damage ray with
 * the healing ray beside it. The Aura of Cold is a 20-foot emanation toggled with a Magic action;
 * its region rolls the cold damage for a creature that enters it or ends its turn there, never
 * for the attuned holder. The rules also deal the damage whenever the emanation enters a creature's
 * space, so its movement and its being switched on around a creature count too (enterOn "any").
 */
export default class CalimemnonCrystal extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Damage Ray",
      targetType: "creature",
      targetCount: 1,
      activationType: "action",
      activationCondition: "Six rays in one Magic action; choose damage or healing for each",
      addItemConsume: true,
      noTemplate: true,
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, bonus: "6", types: ["radiant"] }),
      ],
      data: {
        save: activitySave({ ability: ["dex"], dc: "18" }),
        damage: damagePatch({ onSave: "half" }),
        range: rangePatch({ units: "ft", value: "60", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Healing Ray", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateHealing: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          healingPart: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, bonus: "2", types: ["healing"] }),
          activationOverride: specialActivation("One of the six rays"),
          targetOverride: targetPatch({ type: "creature", count: "1", override: true }),
          rangeOverride: rangePatch({ units: "ft", value: "60", override: true }),
        },
        overrides: { noConsumeTargets: true, noTemplate: true },
      },
      regionPlacer("Aura of Cold", {
        template: { type: "radius", size: "20" },
        activationCondition: "Enable the aura",
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnEnd"],
            enterOn: "any",
            activityName: "Aura of Cold Damage",
            excludeSelf: true,
          }),
        ],
      }),
      regionTrigger("Aura of Cold Damage", {
        condition: "Enters the aura or ends its turn there, or the aura moves onto it (once per turn)",
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["cold"] }),
        ],
      }),
    ];
  }

}
