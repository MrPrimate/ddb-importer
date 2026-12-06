import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Necromancer's Armor (Monsters of Drakkenheim), every light armor: proficient with it while
 * attuned. dnd5e has no per-item armor proficiency, so a transfer effect adds light armor
 * proficiency; dnd5e suppresses it unless the armor is worn and attuned, and only one suit of armor
 * is worn at a time, so in practice it covers this suit alone (DDB's proficiency modifier is not
 * applied). Within 30 feet of an Undead under your control you have Resistance to all damage except
 * Radiant, and each time you take damage an Undead under your control within 30 feet takes the same
 * amount (by hand). DDB ships the resistances restricted to that range, which the parser drops: a
 * disabled transfer effect to enable while such an Undead is near.
 */
export default class NecromancersArmor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Necromancer's Armor: Proficiency",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("lgt", 20, "system.traits.armorProf.value")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you are attuned to this armor, you are proficient with it even if you lack proficiency with light armor. This grants Light armor proficiency while the suit is worn and attuned; you wear one suit at a time, so in practice it covers this suit alone.",
        },
      },
      {
        name: "Necromancer's Armor: Undead Ward",
        changes: DDBEnricherData.allDamageTypes(["radiant"]).map((type) =>
          DDBEnricherData.ChangeHelper.unsignedAddChange(type, 20, "system.traits.dr.value"),
        ),
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While you are within 30 feet of an Undead creature under your control, you have Resistance to all damage except Radiant. Each time you take damage, choose an Undead under your control within 30 feet: it takes the same amount of damage, which can't be reduced or prevented. Enable this effect while such an Undead is near.",
        },
      },
    ];
  }

}
