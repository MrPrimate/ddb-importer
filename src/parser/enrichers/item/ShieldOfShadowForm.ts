import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Shield of Shadow Form (Where Evil Lives): +1 AC (DDB's). Once per dusk, an action turns you into a
 * shadowy cloud for 10 minutes: a 10-foot hovering fly speed as your only movement, resistance to
 * nonmagical bludgeoning, piercing and slashing, and Advantage on Strength, Dexterity and
 * Constitution saves. DDB's 10-foot fly speed on the shield moves into that effect. Ending your turn
 * in a creature's space deals it 6d8 necrotic (the parsed damage, made a trigger that spends nothing).
 */
export default class ShieldOfShadowForm extends DDBEnricherData {

  static FORM = "Shadowy Cloud";

  override get activity(): IDDBActivityData {
    return {
      name: "Engulf in Shadow",
      activationType: "special",
      activationCondition: "In shadowy cloud form, you end your turn in another creature's space",
      overrideActivation: true,
      targetType: "creature",
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        range: specialRange(""),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ShieldOfShadowForm.FORM, {
        activationType: "action",
        condition: "Transform yourself and everything you wear and carry; it ends if you drop to 0 hit points or use an action to end it. You can't talk, manipulate objects, attack, cast spells or manifest powers, and can pass through cracks",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "10" }),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Shield of Shadow Form: Shadowy Cloud",
        activityMatch: ShieldOfShadowForm.FORM,
        options: { transfer: false, durationSeconds: 600, description: "You are a shadowy cloud: fly 10 feet (hover) as your only movement, resistance to nonmagical bludgeoning, piercing and slashing damage, and Advantage on Strength, Dexterity and Constitution saving throws." },
        changes: [
          helper.overrideChange("0", 30, "system.attributes.movement.speeds.walk"),
          helper.overrideChange("0", 30, "system.attributes.movement.speeds.burrow"),
          helper.overrideChange("0", 30, "system.attributes.movement.speeds.climb"),
          helper.overrideChange("0", 30, "system.attributes.movement.speeds.swim"),
          helper.overrideChange("10", 30, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("true", 30, "system.attributes.movement.hover"),
          helper.damageResistanceChange("bludgeoning"),
          helper.damageResistanceChange("piercing"),
          helper.damageResistanceChange("slashing"),
          helper.unsignedAddChange("mgc", 20, "system.traits.dr.bypasses"),
          helper.advantageAbilitySaveChange("str"),
          helper.advantageAbilitySaveChange("dex"),
          helper.advantageAbilitySaveChange("con"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dusk", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
        // the fly speed was DDB's only change on the shield
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== enricher.data.name
          || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined) ?? []).length > 0);
      },
    };
  }

}
