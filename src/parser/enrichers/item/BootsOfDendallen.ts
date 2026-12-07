import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemProperty, setItemCastDetails } from "./_ItemActivities";

/**
 * Boots of Dendallen (The Griffon's Saddlebag: Book One): a Fly Speed equal to your Speed and
 * hover, up to 20 feet up, and 10 extra feet on a Dash (the worn effect, the height and Dash by
 * hand). 4 charges, 1d3 + 1 back at dusk (DDB's): a bonus action and a charge cast expeditious
 * retreat or misty step (DDB's casts, retimed; fallbacks for a missing spell). Curse: pulling them
 * on the first time calls for a DC 16 Wisdom save; on a failure you take 4d8 necrotic damage and
 * can't remove them without remove curse (Curse, no charge), and while cursed you have Disadvantage
 * on Dexterity (Acrobatics) checks and Dexterity saves (the Cursed effect the failed save applies,
 * in place of DDB's always-on one) and standing from Prone costs 10 extra feet. Removing them after
 * costs another 4d8 necrotic (Tear Free).
 */
export default class BootsOfDendallen extends DDBEnricherData {

  static CURSE = "Curse";

  static CAST_ACTIVATION = { type: "bonus" as const, value: 1, condition: "While wearing the boots" };

  // DDB's curse penalties apply from the moment the boots are worn, cursed or not
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BootsOfDendallen.CURSE,
      activationType: "special",
      activationCondition: "The first time you pull the boots on: on a success you know the curse and can remove them at once. On a failure you're cursed and take the damage; you can't remove them unless you are targeted by remove curse or similar magic",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      data: {
        // the curse strikes on donning, before any attunement
        visibility: { requireMagic: false },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: {
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "necrotic" })],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Tear Free", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "When you remove the boots after being cursed by them",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "necrotic" })],
        selfTarget: true,
        noeffect: true,
        // the curse binds before attunement, so tearing the boots off can come first
        data: { visibility: { requireMagic: false } },
      }),
      ...castFallbacks(["Expeditious Retreat", "Misty Step"].map((spell) => ({ spell, charges: 1, activationType: "bonus" as const }))),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Boots of Dendallen: Cursed",
      activityMatch: BootsOfDendallen.CURSE,
      changes: [
        helper.disadvantageSkillChange("acr"),
        helper.disadvantageAbilitySaveChange("dex"),
      ],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Cursed by the Boots of Dendallen: you can't remove them unless targeted by remove curse or similar magic. Disadvantage on Dexterity (Acrobatics) checks and Dexterity saving throws, and righting yourself from Prone costs an extra 10 feet of movement. Removing the boots deals you 4d8 Necrotic damage.",
      },
    }, {
      name: "Boots of Dendallen: Shadow Flight",
      changes: [
        helper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.fly"),
        helper.overrideChange("true", 20, "system.attributes.movement.hover"),
      ],
      options: {
        transfer: true,
        description: "A Fly Speed equal to your Speed, and you can hover up to 20 feet off the ground. When you take the Dash action, you can move an extra 10 feet.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Expeditious Retreat": { activation: BootsOfDendallen.CAST_ACTIVATION },
      "Misty Step": { activation: BootsOfDendallen.CAST_ACTIVATION },
    });
    dropCastFallbacks(this, ["Expeditious Retreat", "Misty Step"]);
  }

}
