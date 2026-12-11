import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Staff of Light and Shadow (World of Warcraft), the Anathema and Benediction records: DDB gives
 * neither state's damage Resistance, so each record carries its own as a transfer effect (necrotic
 * for Anathema, radiant for Benediction). Shadow Mana rolls the d6 against a level 1-5 Necromancy
 * spell's slot; Light-Blessed Healing is described. Switching state at dawn means using the other
 * record. The family record (not munched) names both states and is left alone.
 */
export default class StaffOfLightAndShadow extends DDBEnricherData {

  get state(): "anathema" | "benediction" | null {
    const name = this.ddbName;
    if ((/Anathema/).test(name)) return "anathema";
    if ((/Benediction/).test(name)) return "benediction";
    return null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.state !== "anathema") return [];
    return [
      itemFeature("Shadow Mana", {
        condition: "While holding the staff, when you cast a level 1-5 Necromancy spell that would expend a spell slot: if the number on the die exceeds the spell's level, the slot isn't expended",
        roll: activityRoll({ formula: "1d6", name: "Shadow Mana" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const state = this.state;
    if (!state) return [];
    const type = state === "anathema" ? "necrotic" : "radiant";
    return [
      {
        name: `Staff of Light and Shadow: ${state === "anathema" ? "Necrotic" : "Radiant"} Resistance`,
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange(type)],
        options: { transfer: true },
      },
    ];
  }

}
