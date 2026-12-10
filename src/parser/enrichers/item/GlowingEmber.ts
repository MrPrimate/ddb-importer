import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Glowing Ember (Humblewood Tales): its command word, spoken within 60 feet, makes the crystal glow
 * (bright light 20 feet, dim 20 more, on the crystal) and gives creatures within 20 feet of it
 * Resistance to cold damage while it glows, applied by Glow. Another command word floats it to follow
 * you. Detonate is DDB's DC 13 Dexterity save, 8d6 fire in 20 feet of the crystal, when it can't reach
 * you for 3 rounds or drops to 0 Hit Points (AC 16, 30 Hit Points); it is then destroyed.
 */
export default class GlowingEmber extends DDBEnricherData {

  static GLOW = "Glow";

  override get activity(): IDDBActivityData {
    return {
      name: "Detonate",
      activationType: "special",
      activationCondition: "The glowing crystal can't reach the creature it follows within 3 rounds, or drops to 0 Hit Points: it detonates and is destroyed",
      overrideActivation: true,
      noeffect: true,
      data: {
        range: { value: null, units: "spec", special: "The crystal", override: true },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "radius", size: "20", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        duration: instantDuration(),
        // DDB's parse left the outcome blank; a success takes half
        damage: { onSave: "half" },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const glow = itemFeature(GlowingEmber.GLOW, {
      condition: "Speak the command word within 60 feet of the crystal: it glows and gives off heat until the command word is spoken again. Creatures within 20 feet of it have Resistance to cold damage",
      targetCreature: true,
      targetCount: "",
      range: { value: "60", units: "ft" },
      duration: { value: "", units: "spec", special: "While the ember glows" },
      effects: true,
    });
    foundry.utils.setProperty(glow, "build.targetOverride.template", { count: "", contiguous: false, type: "radius", size: "20", width: "", height: "", units: "ft" });
    foundry.utils.setProperty(glow, "overrides.noTemplate", false);
    return [
      glow,
      itemFeature("Float", {
        condition: "Speak the other command word: the crystal floats 5 feet off the ground and follows you if you move more than 20 feet from it, or stops floating",
        duration: { value: "", units: "spec", special: "Until the command word is spoken again" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Glowing Ember: Warmth",
        activityMatch: GlowingEmber.GLOW,
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("cold")],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Resistance to cold damage while within 20 feet of the glowing ember." },
      },
    ];
  }

}
