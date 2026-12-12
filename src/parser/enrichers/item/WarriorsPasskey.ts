import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch, selfEnchant } from "../data/ActivityShapes";

/**
 * Warrior's Passkey (The Book of Many Things): a key that casts knock as an action while in its
 * key form, and a bonus action turns it into a magic longsword and back. DDB ships it as a wondrous
 * item, so it is stubbed as a weapon: an improvised 1d4 bludgeoning key whose Transform
 * self-enchantment makes it the sword (martial melee, +1, 1d10 force, proficient), as the
 * Infiltrator's Key and Veteran's Cane do. DDB's +1 and 1d10 force modifiers belong to the sword
 * form only, so the key carries neither, and the sword form hides the knock cast. Reverting when the
 * sword leaves your grasp or your attunement ends is left to the player.
 */
export default class WarriorsPasskey extends DDBEnricherData {

  static SPELL = "Knock";

  static FORM = "Longsword Form";

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "improv", baseItem: "" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      allowCritical: true,
      data: {
        attack: attackPatch({ type: "melee", classification: "weapon" }),
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Transform", type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "bonus",
          activationCondition: "While holding the key: it becomes a magic longsword, or a key again. It reverts when it leaves your grasp or your attunement ends",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: selfEnchant(),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          damage: {
            base: { number: 1, denomination: 4, types: ["bludgeoning"], bonus: "", custom: { enabled: false, formula: "" }, scaling: { number: 1 } },
          },
          range: { value: null, long: null, reach: 5, units: "ft" },
          magicalBonus: null,
          mastery: "",
          properties: ["mgc"],
        },
      },
    };
  }

  // knock has no limit in the text, so the key casts it at will, in its key form only
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [WarriorsPasskey.SPELL] });
    setItemCastDetails(this.data, {
      [WarriorsPasskey.SPELL]: {
        activation: actionActivation("While holding the key in its key form"),
      },
    });
    WarriorsPasskey.hideKnockById(this.data);
  }

  /**
   * Points the sword form's Knock visibility changes at the Knock activity's id, which it keeps when
   * a missing spell turns the cast into a utility, so the form hides neither more nor less than Knock.
   */
  static hideKnockById(data: IEnricherItems): void {
    const activities = (data.system as { activities?: Record<string, I5eActivity> }).activities ?? {};
    const knock = Object.entries(activities)
      .find(([, activity]) => activity.type === "cast" && itemCastSpellName(activity) === WarriorsPasskey.SPELL);
    if (!knock) return;
    const id = knock[1]._id ?? knock[0];
    const form = (data.effects ?? []).find((effect) => effect.name === WarriorsPasskey.FORM);
    for (const change of form?.system?.changes ?? []) {
      if (change.key.startsWith("activities[cast].")) change.key = change.key.replace("activities[cast].", `system.activities.${id}.`);
    }
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: WarriorsPasskey.FORM,
        type: "enchant",
        activityMatch: "Transform",
        changes: [
          helper.overrideChange("{} (Longsword)", 20, "name"),
          helper.overrideChange("Revert to Key", 20, "activities[enchant].name"),
          helper.overrideChange("martialM", 20, "system.type.value"),
          helper.overrideChange("longsword", 20, "system.type.baseItem"),
          helper.overrideChange("sap", 20, "system.mastery"),
          helper.overrideChange("1", 20, "system.magicalBonus"),
          helper.overrideChange("1", 20, "system.proficient"),
          helper.overrideChange("10", 20, "system.damage.base.denomination"),
          helper.unsignedAddChange("-bludgeoning", 20, "system.damage.base.types"),
          helper.unsignedAddChange("force", 20, "system.damage.base.types"),
          // knock is cast in key form only; a level range of 1 to 0 hides it at every level. Cleanup
          // retargets these at the Knock activity's id (hideKnockById)
          helper.overrideChange("1", 20, "activities[cast].visibility.level.min"),
          helper.overrideChange("0", 20, "activities[cast].visibility.level.max"),
        ],
      },
    ];
  }

}
