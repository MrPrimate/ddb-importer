import WeaponProperties from "./_WeaponProperties";
import { itemFeature, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Hurricane Lance (The Griffon's Saddlebag: Book One): a +2 lance (DDB's) with 4 charges, 1d4 back at
 * dawn (DDB's). A charge and a Magic action surround you with wind for 1 minute, letting you Disengage
 * as a Bonus Action (Flurry of Wind); a second charge, no action, extends it to your mount (Wind for the
 * Mount). Once per dawn it casts thunderwave as a level 3 spell, save DC 16 (DDB's cast).
 */
export default class HurricaneLance extends WeaponProperties {

  static FLURRY = "Flurry of Wind";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature(HurricaneLance.FLURRY, {
        activationType: "action",
        condition: "Wind surrounds you: you can take the Disengage action as a Bonus Action. It ends early if you are Unconscious or no longer holding the lance",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
        effects: true,
      })),
      offMidiHitPath(itemFeature("Wind for the Mount", {
        activationType: "special",
        condition: "No action required, while surrounded by the Flurry of Wind: extend it to the mount you're riding until you dismount or are forced off",
        charges: "1",
        targetCreature: true,
        rangeSpecial: "The mount you're riding",
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Hurricane Lance: Flurry of Wind",
      activityMatch: HurricaneLance.FLURRY,
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Surrounded by a flurry of wind: you can take the Disengage action as a Bonus Action. Ends early if you are Unconscious or no longer holding the lance.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { Thunderwave: { dc: 16, level: 3 } });
  }
}
