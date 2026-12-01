import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Pride Silk Outfit (Explorer's Guide to Wildemount): if you aren't wearing armor, your base Armor
 * Class is 11 + your Dexterity modifier while wearing it. DDB types it as light armor (AC 11), which
 * would count as armor and switch off Unarmored Defense; it imports as clothing with an AC formula
 * that applies only while unarmored, so dnd5e takes the better of it and any other.
 */
export default class PrideSilkOutfit extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Pride Silk Outfit",
        changes: [
          DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("11 + @abilities.dex.mod"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "If you aren't wearing armor, your base Armor Class is 11 + your Dexterity modifier while wearing this outfit.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.type.value", "clothing");
        foundry.utils.setProperty(enricher.data, "system.type.baseItem", "");
        foundry.utils.setProperty(enricher.data, "system.armor.value", null);
        foundry.utils.setProperty(enricher.data, "system.armor.dex", null);
      },
    };
  }

}
