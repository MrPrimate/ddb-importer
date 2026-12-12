import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage } from "./_ItemActivities";
import { activityRange, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Sharkrazor Mantle (The Griffon's Saddlebag: Book One): a Swim Speed of 60 feet (DDB's) and underwater
 * breathing (text). A creature that grapples or restrains you while touching you takes 1d6 Piercing
 * damage then and at the start of each of its turns until that ends (Razor Skin, DDB's damage given its
 * dice). Advantage on Perception and Survival checks to find or track a creature missing Hit Points (AC5e
 * opt-ins, or disabled toggles); attacks against such an Invisible creature lose the Disadvantage (text).
 */
export default class SharkrazorMantle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Razor Skin",
      activationType: "special",
      activationCondition: "A creature successfully grapples you or gives you the Restrained condition while touching you, and again at the start of each of its turns until that condition ends or it stops touching you",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "piercing" })] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const when = "a check to find or track a creature missing any of its Hit Points";
    return [
      ...optinSkillAdvantage("Sharkrazor Mantle: Blood Scent (Perception)", "prc", when, "Advantage on Wisdom (Perception) checks made to find or track a creature that's missing any of its Hit Points."),
      ...optinSkillAdvantage("Sharkrazor Mantle: Blood Scent (Survival)", "sur", when, "Advantage on Wisdom (Survival) checks made to find or track a creature that's missing any of its Hit Points."),
    ];
  }

}
