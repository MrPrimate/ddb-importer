import DDBEnricherData from "../data/DDBEnricherData";
import { regionPlacer, regionTrigger } from "../data/RegionBuilders";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemProperty, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Dissuader (Arcana Unleashed): a +1 quarterstaff (DDB's) whose three properties are each once per
 * dawn, as the official staff. Calm Emotions (DC 15) is a cast on its own use; DDB ships it on the
 * item's one dawn use. The Dissuading Aura is a 30-foot emanation for 1 minute whose region offers
 * the DC 15 Wisdom save (Frightened until the start of the creature's next turn) when a creature
 * enters it, the aura moves onto it, or it ends its turn there. Repel is a Reaction DC 15 Strength
 * save in a 30-foot emanation; the push is by hand. The parse put the aura's minute on the attack.
 */
export default class Dissuader extends DDBEnricherData {

  static CASTS = [
    { spell: "Calm Emotions", dc: 15, activation: { type: "action" as const, value: 1, condition: "" } },
  ];

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      regionPlacer("Dissuading Aura", {
        template: { type: "radius", size: "30" },
        activationType: "action",
        activationCondition: "While holding the staff",
        duration: { value: "1", units: "minute" },
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnEnd"],
            enterOn: "any",
            activityName: "Dissuading Aura Save",
            excludeSelf: true,
            // the text has no once-per-turn clause: entering and ending a turn inside are two saves
            oncePerTurn: false,
          }),
        ],
      }),
      regionTrigger("Dissuading Aura Save", {
        condition: "A creature you can see enters the emanation or ends its turn there, or the emanation enters its space: you can force the save",
        save: { ability: ["wis"], dc: "15" },
      }),
      itemProperty("Repel", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], formula: "15" },
        activationType: "reaction",
        condition: "When a creature enters a space within 5 feet of you: each creature of your choice that fails is pushed up to 30 feet straight away from you",
        template: { type: "radius", size: "30" },
        range: { value: null, units: "self" },
        uses: { max: "1", period: "dawn" },
        noeffect: true,
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
          target: { affects: { choice: true } },
        },
      }),
      ...ownUseCastFallbacks(Dissuader.CASTS),
      ...ownUseCasts(this, Dissuader.CASTS),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dissuaded",
        activityMatch: "Dissuading Aura Save",
        statuses: ["Frightened"],
        options: {
          transfer: false,
          expiry: "targetStart",
          description: "Frightened until the start of its next turn.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, Dissuader.CASTS);
    dropOwnUseCastFallbacks(this, Dissuader.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      // each property's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
