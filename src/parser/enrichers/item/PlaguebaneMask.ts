import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";
import { activityDuration, damagePatch, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Plaguebane Mask (The Griffon's Saddlebag: Book One): Advantage on saves to avoid or end the Poisoned
 * condition or magical contagions from an airborne source (an opt-in), with Resistance to their Poison
 * damage (text). 3 charges, 1d3 back at dawn (DDB's): a Magic action and a charge exhale a 15-foot Cone
 * of pollen, a DC 15 Constitution save for 2d8 Poison damage and Speed halved until the end of its next
 * turn unless immune to Poisoned, half damage only on a success (Pollen Breath).
 */
export default class PlaguebaneMask extends DDBEnricherData {

  static BREATH = "Pollen Breath";

  override get activity(): IDDBActivityData {
    return {
      name: PlaguebaneMask.BREATH,
      activationType: "action",
      activationCondition: "Hold the beak's nostrils closed with a free hand and exhale thick pollen. Apply the Pollen effect only to creatures that fail the save",
      overrideActivation: true,
      targetType: "creature",
      overrideTarget: true,
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "cone", size: "15", units: "ft" }),
          override: true,
        }),
        damage: damagePatch({ onSave: "half" }),
        duration: activityDuration({ units: "round", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Plaguebane Mask: Pollen",
        activityMatch: PlaguebaneMask.BREATH,
        changes: [{
          ...DDBEnricherData.ChangeHelper.movementMultiplierChange(0.5),
          conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } }),
        }],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetEnd",
          description: "Speed halved until the end of your next turn. No effect on a creature immune to the Poisoned condition.",
        },
      },
      ...optinSaveAdvantage(
        "Plaguebane Mask",
        "the save avoids or ends the Poisoned condition or a magical contagion from an airborne source",
        "Advantage on saving throws to avoid or end the Poisoned condition or magical contagions from an airborne source, and Resistance to Poison damage they deal.",
      ),
    ];
  }

}
