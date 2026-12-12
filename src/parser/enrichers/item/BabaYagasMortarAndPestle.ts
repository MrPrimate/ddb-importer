import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import BabaYagasMortar from "./BabaYagasMortar";
import BabaYagasPestle from "./BabaYagasPestle";
import { itemActivity, itemFeature, itemUses } from "./_ItemActivities";
import { activityDuration, attackPatch, damagePatch, feetRange } from "../data/ActivityShapes";

/**
 * Baba Yaga's Mortar and Pestle (Tasha's Cauldron of Everything), the pair's record. DDB ships it as
 * a wondrous item, so it is stubbed as the pestle's +3 quarterstaff, with the pestle's record's
 * pestle form (Transform), its 12 charges (up to 3 for 1d8 force each on a melee hit), Traverse the
 * Night, Perfect Tools (an action once per short or long rest) and Primal Parts (the pestle grinds
 * the mortar's contents for 4d10 force damage at the start of each of your turns for a minute). The
 * parser merged the charge damage and the grinding into one action spending a charge. Used as
 * alchemist's supplies, brewer's supplies, cook's utensils, an herbalism kit or a poisoner's kit,
 * its checks have Advantage: a transfer effect on those tools, which also covers another set of
 * the same tools.
 */
export default class BabaYagasMortarAndPestle extends DDBEnricherData {

  static TOOLS = ["Alchemist's Supplies", "Brewer's Supplies", "Cook's Utensils", "Herbalism Kit", "Poisoner's Kit"];

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "simpleM", baseItem: "quarterstaff" },
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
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
      itemActivity(BabaYagasMortar.TRAVERSE.name as string, DDBEnricherData.ACTIVITY_TYPES.UTILITY, BabaYagasMortar.TRAVERSE),
      BabaYagasPestle.chargeDamage,
      itemFeature("Perfect Tools", {
        activationType: "action",
        condition: "Name a nonmagical plant, mineral or fluid worth 10 gp or less: the mortar fills with it",
        period: "sr",
      }),
      itemActivity("Primal Parts", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "action",
        activationCondition: "With the mortar within 5 feet: whatever is in the mortar takes the damage at the start of each of your turns until you stop it; only magic items are unaffected",
        targetType: "creatureOrObject",
        targetCount: 1,
        data: {
          damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 10, types: ["force"] })] }),
          range: feetRange("5"),
          duration: activityDuration({ units: "minute", value: "1" }),
        },
      }),
      BabaYagasPestle.pestleForm.activity,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const tools = DICTIONARY.actor.proficiencies
      .filter((tool) => tool.type === "Tool" && BabaYagasMortarAndPestle.TOOLS.includes(tool.name) && tool.baseTool);
    return [
      BabaYagasPestle.pestleForm.effect,
      {
        name: "Mortar and Pestle: Tool Checks",
        changes: tools.map((tool) => DDBEnricherData.ChangeHelper.rollModeChange(
          `system.tools.${tool.baseTool}.roll.mode`, DDBEnricherData.ChangeHelper.ADVANTAGE,
        )),
        options: {
          transfer: true,
          description: "Advantage on checks you make using the mortar and pestle as alchemist's supplies, brewer's supplies, cook's utensils, an herbalism kit or a poisoner's kit.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const bludgeoning = (denomination: number) => ({
      number: 1, denomination, types: ["bludgeoning"], bonus: "", custom: { enabled: false, formula: "" }, scaling: { number: 1 },
    });
    return {
      ...itemUses(this, "12", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      data: {
        system: {
          damage: { base: bludgeoning(6), versatile: bludgeoning(8) },
          range: { value: null, long: null, reach: 5, units: "ft" },
          magicalBonus: 3,
          mastery: "topple",
          properties: ["mgc", "ver"],
        },
      },
    };
  }

}
