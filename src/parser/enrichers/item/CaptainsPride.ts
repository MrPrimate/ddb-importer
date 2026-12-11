import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemUses } from "./_ItemActivities";
import { activityDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Captain's Pride (The Griffon's Saddlebag: Book Two), the root and its leather and studded leather
 * records: while worn, climbing and swimming cost no extra movement (climbing and swimming speeds
 * equal to your walking speed) and you can breathe underwater. Once per dawn, a bonus action shifts
 * you into a watery elemental form for up to 1 minute (concentration): +10 feet of speed,
 * resistance to nonmagical bludgeoning, piercing and slashing and to acid, Advantage on checks to
 * avoid or escape being grappled or restrained (an AC5e opt-in, or a disabled effect without
 * AC5e), and escaping any grapple or restraint on the shift. DDB applies the form's speed and
 * resistances all the time; they move into the form's effect.
 */
export default class CaptainsPride extends DDBEnricherData {

  static FORM = "Watery Form";

  override get activity(): IDDBActivityData {
    return {
      name: CaptainsPride.FORM,
      activationType: "bonus",
      activationCondition: "Shift into a watery, elemental form; if you are grappled or restrained when you shift, you escape",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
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

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const walk = "@attributes.movement.speeds.walk";
    return [
      {
        name: "Captain's Pride: Seafarer",
        changes: [
          helper.upgradeChange(walk, 5, "system.attributes.movement.speeds.climb"),
          helper.upgradeChange(walk, 5, "system.attributes.movement.speeds.swim"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Climbing and swimming don't cost you extra movement, and you can breathe underwater.",
        },
      },
      {
        name: "Captain's Pride: Watery Form",
        activityMatch: CaptainsPride.FORM,
        changes: [
          helper.unsignedAddChange("10", 20, "system.attributes.movement.speeds.walk"),
          helper.damageResistanceChange("bludgeoning"),
          helper.damageResistanceChange("piercing"),
          helper.damageResistanceChange("slashing"),
          helper.addChange("mgc", 20, "system.traits.dr.bypasses"),
          helper.damageResistanceChange("acid"),
        ],
        ac5eChanges: [
          helper.ac5eChange("optin; skill.acr || skill.ath || ability.str || ability.dex; name=Watery Form; description=Check to avoid or escape being grappled or restrained", 20, "flags.automated-conditions-5e.check.advantage"),
        ],
        options: {
          transfer: false,
          description: "Your speed increases by 10 feet. Resistance to bludgeoning, piercing and slashing damage from nonmagical attacks and to acid damage. Advantage on ability checks to avoid or escape being grappled or restrained. While you're underwater, Wisdom (Perception) checks made to see you have Disadvantage. The magical-attack bypass applies to all of your bludgeoning, piercing and slashing resistances while the form lasts.",
        },
      },
      {
        name: "Captain's Pride: Watery Form (Escape)",
        ac5eNever: true,
        changes: [
          helper.advantageSkillChange("acr"),
          helper.advantageSkillChange("ath"),
          helper.abilityCheckRollModeChange("str", helper.ADVANTAGE),
          helper.abilityCheckRollModeChange("dex", helper.ADVANTAGE),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While in watery form, Advantage on ability checks to avoid or escape being grappled or restrained. Enable this effect for a qualifying check.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, [
          "system.traits.dr.value",
          "system.traits.dr.bypasses",
          "system.attributes.movement.speeds.walk",
        ]);
      },
    };
  }

}
