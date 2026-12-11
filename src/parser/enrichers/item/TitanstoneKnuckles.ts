import DDBEnricherData from "../data/DDBEnricherData";
import { artifactStage, finishOwnUseCasts, itemFeature, itemUses, ownUseCasts } from "./_ItemActivities";
import { actionActivation, activityDuration, durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Titanstone Knuckles, a Vestige of Divergence (Tal'Dorei Campaign Setting Reborn; Dormant, Awakened,
 * Exalted, the unsuffixed record carrying the exalted text): your Strength score becomes 22, 24 or
 * 26 while worn; weapon attacks deal double damage to objects (by hand). Awakened: enlarge/reduce on
 * yourself, enlarge only, as an action for 10 minutes, once per long rest (its own use). Exalted:
 * while so enlarged, resistance to cold, fire, lightning and thunder damage. The unsuffixed record's
 * Strength change had no value, so the effect is rebuilt per stage.
 */
export default class TitanstoneKnuckles extends DDBEnricherData {

  static RESIST = "Titanic Resilience";

  get stage(): number {
    return artifactStage(this.ddbName);
  }

  get casts(): Parameters<typeof ownUseCasts>[1] {
    return [{
      spell: "Enlarge/Reduce",
      period: "lr" as const,
      activation: actionActivation("On yourself, enlarge only"),
      duration: durationPatch({ units: "minute" as const, value: "10", special: "", concentration: true }),
      range: { value: "", units: "self" as const },
      target: targetPatch({
        type: "self",
        count: "",
        choice: false,
        special: "",
        template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        prompt: false,
      }) as Omit<I5eActivityTarget, "override">,
    }];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stage < 1) return [];
    return [
      ...ownUseCasts(this, this.casts),
      ...(this.stage >= 2
        ? [itemFeature(TitanstoneKnuckles.RESIST, {
          condition: "While you are enlarged by the gauntlets' enlarge/reduce",
          duration: activityDuration({ units: "minute", value: "10" }),
          effects: true,
        })]
        : []),
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.stage < 1) return;
    finishOwnUseCasts(this, this.casts);
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const strength = [22, 24, 26][this.stage];
    return [
      {
        name: "Titanstone Knuckles",
        changes: [helper.upgradeChange(`${strength}`, 3, "system.abilities.str.value")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: `Your Strength score becomes ${strength} while you wear the gauntlets.` },
      },
      ...(this.stage >= 2
        ? [{
          name: "Titanstone Knuckles: Titanic Resilience",
          activityMatch: TitanstoneKnuckles.RESIST,
          changes: ["cold", "fire", "lightning", "thunder"].map((type) => helper.damageResistanceChange(type)),
          options: { transfer: false, durationSeconds: 600, description: "Resistance to cold, fire, lightning and thunder damage while enlarged by the gauntlets." },
        }]
        : []),
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.stage < 1) return { retainActivityUseSpent: true };
    return { ...itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
