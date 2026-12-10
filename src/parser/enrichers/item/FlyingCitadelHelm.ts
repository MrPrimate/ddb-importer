import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Flying Citadel Helm (Dragonlance: Shadow of the Dragon Queen), as the Spelljamming Helm: attuned
 * and sitting in it, while you concentrate as on a spell you move the citadel up to 80 feet a round
 * (8 miles an hour), steer it, and see and hear from its highest point; Transfer Attunement is an
 * action or a bonus action touching a willing spellcaster. The parsed DC 20 Dexterity save (6d12
 * bludgeoning, half on a success) is the Crash when the helm is destroyed and the citadel lands.
 */
export default class FlyingCitadelHelm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Crash",
      activationType: "special",
      activationCondition: "The helm is destroyed and the crumbling citadel lands (it descends 30 feet a round): each creature on the citadel or on the ground within 120 feet of it",
      noConsumeTargets: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: { value: "120", units: "ft", special: "", override: true },
        duration: instantDuration(),
        damage: { onSave: "half" },
        // the destroyed helm's crash happens whoever is attuned
        visibility: { requireMagic: false } as I5eActivity["visibility"],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Pilot the Citadel", {
        condition: "Attuned and sitting in the helm: move the citadel up to 80 feet a round (8 miles an hour), steer it, and see and hear from its highest point",
        duration: { value: "", units: "spec", special: "While you concentrate" },
      }),
      itemFeature("Transfer Attunement", {
        activationType: "bonus",
        condition: "Or an action: touch a willing spellcaster; it attunes to the helm immediately and your attunement ends",
        targetCreature: true,
        range: { value: "", units: "touch" },
      }),
    ];
  }

  /** Piloting holds concentration, as on a spell. */
  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        for (const activity of Object.values((enricher.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
          if (activity.name === "Pilot the Citadel") foundry.utils.setProperty(activity, "duration.concentration", true);
        }
      },
    };
  }

}
