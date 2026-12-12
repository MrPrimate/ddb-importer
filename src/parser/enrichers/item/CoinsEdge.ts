import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { attackPatch, damagePatch, permanentDuration, selfEnchant } from "../data/ActivityShapes";

/**
 * Coin's Edge (Obojima: Tales from the Tall Grass): flipped into the air, the magic coin becomes a
 * mundane dagger, for good. Built as an improvised weapon (a thrown coin) whose Flip the Coin
 * self-enchantment makes it a dagger, so dnd5e handles finesse, thrown range and proficiency. The
 * dagger is not magical, and the enchantment hides Flip the Coin, which can't be undone.
 */
export default class CoinsEdge extends DDBEnricherData {

  static FLIP = "Flip the Coin";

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
        init: { name: CoinsEdge.FLIP, type: DDBEnricherData.ACTIVITY_TYPES.ENCHANT },
        build: { generateActivation: true, generateConsumption: false },
        overrides: {
          activationType: "action",
          activationCondition: "Flip the coin into the air: it becomes a mundane dagger, and this can't be undone",
          noConsumeTargets: true,
          noTemplate: true,
          targetType: "self",
          allowMagical: true,
          data: {
            enchant: selfEnchant(),
            duration: permanentDuration(),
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
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Dagger Form",
        type: "enchant",
        activityMatch: CoinsEdge.FLIP,
        changes: [
          helper.overrideChange("{} (Dagger)", 20, "name"),
          helper.overrideChange("simpleM", 20, "system.type.value"),
          helper.overrideChange("dagger", 20, "system.type.baseItem"),
          ...(this.is2014 ? [] : [helper.overrideChange("nick", 20, "system.mastery")]),
          helper.unsignedAddChange("-bludgeoning", 20, "system.damage.base.types"),
          helper.unsignedAddChange("piercing", 20, "system.damage.base.types"),
          helper.unsignedAddChange("-mgc", 20, "system.properties"),
          ...["fin", "lgt", "thr"].map((property) => helper.unsignedAddChange(property, 20, "system.properties")),
          helper.overrideChange("20", 20, "system.range.value"),
          helper.overrideChange("60", 20, "system.range.long"),
          // a level range of 1 to 0 hides the flip at every level: the coin can't be changed back
          helper.overrideChange("1", 20, "activities[enchant].visibility.level.min"),
          helper.overrideChange("0", 20, "activities[enchant].visibility.level.max"),
        ],
        options: {
          durationSeconds: null,
          description: "The coin is a mundane dagger for good.",
        },
        data: { _id: utils.namedIDStub("Coins Edge Dagger", { prefix: "ench", postfix: "ef" }) },
      },
    ];
  }

}
