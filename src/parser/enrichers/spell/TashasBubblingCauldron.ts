import DDBEnricherData from "../data/DDBEnricherData";
import ItemRarity from "../../../lib/ItemRarity";
import { activityActivation } from "../data/ActivityShapes";

export default class TashasBubblingCauldron extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get summonsFunction(): ((data: ICompanionData) => Promise<ICompanionResult>) | null {
    return DDBImporter.lib.DDBSummonsInterface.getBubblingCauldrons;
  }

  override get generateSummons(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Create Cauldron",
      noTemplate: true,
      profileKeys: [
        { count: 1, name: "TashasBubblingCauldron" },
      ],
      addItemConsume: true,
      itemConsumeValue: "-@attributes.spell.dc",
      data: {
        img: "systems/dnd5e/icons/svg/activity/summon.svg",
        target: {
          override: true,
          template: {
            count: "1",
            contiguous: false,
            type: "",
            size: "",
            height: "",
            units: "",
          },
          affects: {},
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Withdraw Potion",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          img: "systems/dnd5e/icons/svg/ink-pot.svg",
          generateDamage: true,
          generateConsumption: true,
          consumeItem: true,
          noSpellslot: true,
          generateAttack: false,
          noeffect: true,
          activationOverride: activityActivation({ type: "bonus" }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    let descriptionSuffix = "";
    if (this.ddbParser.itemCompendium?.index) {
      const possibleItems = this.ddbParser.itemCompendium.index
        .filter((i: Record<string, any>) => ItemRarity.keys(i.system).some((r) => ["common", "uncommon"].includes(r))
          && i.type == "consumable"
          && i.system.type.value === "potion"
          && i.name.toLowerCase().includes("potion"),
        );
      if (possibleItems.length > 0) {
        descriptionSuffix += `<details>
<summary><strong>Suggested Potions</strong></summary>`;
        for (const item of possibleItems) {
          descriptionSuffix += `<p>@UUID[${item.uuid}]</p>`;
        }
        descriptionSuffix += "</details>";
      }
    }
    descriptionSuffix += `
<section class="secret ddbSecret" id="secret-ddbTasBubCauldro">
<p><strong>Implementation Details</strong></p>
<p>The Uses of this spell represent the number of potions remaining in the cauldron, which is reset by the <strong>Create Cauldron</strong> activity.</p>
<p>The <strong>Withdraw Potion</strong> activity will consume a use of the cauldron.</p>
</section>`;
    return {
      descriptionSuffix,
      uses: {
        // "equal to your spellcasting ability modifier (minimum 1)"
        max: "max(1, @attributes.spell.mod)",
        spent: null,
      },
    };
  }

}
