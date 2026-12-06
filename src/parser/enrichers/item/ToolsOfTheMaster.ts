import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { rarityValue } from "./_RarityTier";

/**
 * Tools of the Master (Exploring Eberron), one record per tool and rarity: +1 (Uncommon), +2 (Rare) or
 * +3 (Very Rare) to ability checks made with the tool, the tool named in the record ("Tools of the
 * Master, Smith's Tools (Rare)") and keyed by DICTIONARY's base tool, and to spell attack rolls of
 * spells cast with the tool as the spellcasting focus. Both are AC5e opt-ins, labelled with the tool
 * and bonus so two equipped sets can be told apart, or disabled effects to enable without AC5e: the
 * item is a trinket, not a dnd5e tool item, so a check with a mundane set of the same tool shares the
 * actor's tool entry. DDB's effect added the bonus to every spell attack. DDB's unsuffixed record
 * names no tool, and reads as Uncommon.
 */
export default class ToolsOfTheMaster extends DDBEnricherData {

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  /** The tool named in the record ("Smith's Tools"), undefined on the unsuffixed record. */
  get toolName(): string | undefined {
    return (/^Tools of the Master, (.+?) \(/).exec(this.recordName)?.[1]?.replace(/’/g, "'");
  }

  /** The dnd5e tool key of the record's tool, from its name. */
  get toolKey(): string | undefined {
    const tool = this.toolName;
    if (!tool) return undefined;
    return DICTIONARY.actor.proficiencies.find((proficiency) => proficiency.type === "Tool" && proficiency.name === tool)?.baseTool ?? undefined;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bonus = rarityValue(this.recordName, { uncommon: "1", rare: "2", "very rare": "3" });
    const label = `Tools of the Master${this.toolName ? ` (${this.toolName})` : ""} +${bonus}`;
    const focusName = "Tools of the Master: Spell Focus";
    const focusDescription = `+${bonus} to spell attack rolls of spells you cast using the tool as your spellcasting focus.`;
    const effects: IDDBEffectHint[] = [
      {
        name: focusName,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange(`bonus=${bonus}; optin; isSpell; name=${label}; description=A spell cast with this tool as your spellcasting focus`, 20, "flags.automated-conditions-5e.attack.bonus")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: focusDescription },
      },
      {
        name: focusName,
        ac5eNever: true,
        changes: ["msak", "rsak"].map((type) => helper.signedAddChange(bonus, 20, `system.rolls.attack.${type}.bonus`)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${focusDescription} Enable this effect while you use it as your focus.` },
      },
    ];
    const key = this.toolKey;
    if (!key) return effects;
    const checkName = "Tools of the Master: Tool Checks";
    const checkDescription = `+${bonus} to ability checks you make using this set of tools.`;
    return [
      ...effects,
      {
        name: checkName,
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange(`bonus=${bonus}; optin; tool.${key}; name=${label}; description=A check made using this set of tools`, 20, "flags.automated-conditions-5e.check.bonus")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: checkDescription },
      },
      {
        name: checkName,
        ac5eNever: true,
        changes: [helper.unsignedAddChange(bonus, 20, `system.tools.${key}.roll.bonus`)],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${checkDescription} Enable this effect while you use them.` },
      },
    ];
  }

}
