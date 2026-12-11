import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, setItemCastDetails } from "./_ItemActivities";
import { actionActivation, activityDuration, activityRange, activityTemplate, durationPatch, instantDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Djinn and Tonic (The Griffon's Saddlebag: Book Two): the common potion's wind tussles your hair
 * and clothes for 1 hour. The rare variant (and the root, which carries its text) instead gives you
 * gaseous form for 10 minutes with no concentration, ended early with an action; when it ends, Large
 * and smaller creatures within 30 feet make a DC 15 Strength save or are pushed 10 feet and knocked
 * Prone.
 */
export default class DjinnAndTonic extends DDBEnricherData {

  static REMATERIALIZE = "Rematerialize";

  get recordName(): string {
    return this.ddbName;
  }

  get isRare(): boolean {
    return this.recordName !== "Djinn and Tonic (Common)";
  }

  override get type(): IDDBActivityType | null {
    return this.isRare ? null : DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  // the rare drink is its gaseous form cast; DDB's parsed save describes the rematerializing
  override get stopDefaultActivity(): boolean {
    return this.isRare;
  }

  override get activity(): IDDBActivityData | null {
    if (this.isRare) return null;
    return {
      name: "Drink",
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isRare) return [];
    return [
      itemProperty(DjinnAndTonic.REMATERIALIZE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["str"], dc: "15" },
        condition: "When the gaseous form ends: each Large or smaller creature within 30 feet of you",
        template: activityTemplate({ type: "radius", size: "30" }),
        range: selfRange(),
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isRare) {
      return [
        {
          name: "Djinn and Tonic: Windswept",
          options: { transfer: false, durationSeconds: 3600, description: "A magical wind tussles your hair, cloak and clothing dramatically." },
        },
      ];
    }
    return [
      {
        name: "Djinn and Tonic: Pushed and Prone",
        activityMatch: DjinnAndTonic.REMATERIALIZE,
        statuses: ["Prone"],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Pushed 10 feet away from the drinker and knocked Prone." },
      },
    ];
  }

  // the drink spends one of the stack rather than deleting the last potion, so Rematerialize is still
  // on the sheet when the gaseous form ends
  override get override(): IDDBOverrideData | null {
    // the drink is a cast, which has no effects for a tracking effect to link to
    return this.isRare ? { spendOwnQuantity: true, trackingEffect: false } : null;
  }

  override async cleanup(): Promise<void> {
    if (!this.isRare) return;
    setItemCastDetails(this.data, {
      "Gaseous Form": {
        activation: actionActivation("Drink the potion: you gain the effect of gaseous form for 10 minutes, with no concentration, or until you end it with an action. The spell's effect keeps its own 1-hour duration: end it after 10 minutes"),
        duration: durationPatch({ units: "minute", value: "10", special: "", concentration: false }),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
        ignoreProperties: ["concentration"],
      },
    });
  }

}
