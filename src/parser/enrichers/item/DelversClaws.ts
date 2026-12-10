import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Delver's Claws (Bigby Presents: Glory of the Giants): the glove is a simple melee weapon with the
 * finesse and light properties dealing 1d4 slashing. DDB records it as a wondrous item, so it is
 * stubbed as a weapon (the Arcane Propulsion Arm precedent): dnd5e then picks Strength or Dexterity
 * and applies weapon proficiency and bonuses. A burrowing speed equal to your walking speed and
 * blindsight 15 feet (DDB's). Invoking the rune, an action once per dawn (the item's use, kept spent
 * across a re-import): spend Hit Dice up to your
 * proficiency bonus (the largest first, as dnd5e cannot ask) and regain their roll plus your
 * Constitution modifier.
 */
export default class DelversClaws extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return {
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: "simpleM", baseItem: "" },
    };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      noTemplate: true,
      allowCritical: true,
      data: {
        attack: { ability: "", type: { value: "melee", classification: "weapon" } },
        damage: { includeBase: true, parts: [] },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Invoke the Rune", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "action",
        activationCondition: "Spend Hit Dice, up to your proficiency bonus",
        noConsumeTargets: false,
        addItemConsume: true,
        additionalConsumptionTargets: [{
          type: "hitDice",
          target: "largest",
          value: "1",
          scaling: { mode: "amount", formula: "" },
        } as I5eConsumptionTarget],
        addConsumptionScalingMax: "@prof",
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd + @abilities.con.mod", type: "healing" }),
        },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]),
      func: ({ enricher }) => {
        const document = enricher.data;
        if (document.type !== "weapon") return;
        const system = document.system as unknown as Record<string, any>;
        // a weapon's damage is base and versatile; the wondrous parse leaves an equipment "parts" list
        const noScaling = { mode: "", number: null, formula: "" };
        system.damage = {
          base: { ...DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["slashing"] }), scaling: noScaling },
          versatile: { ...DDBEnricherData.basicDamagePart({}), scaling: noScaling },
        };
        system.range = { ...(system.range ?? {}), value: 5, long: null, reach: null, units: "ft" };
        system.properties = [...new Set([...(system.properties ?? []), "fin", "lgt", "mgc"])];
      },
    };
  }

}
