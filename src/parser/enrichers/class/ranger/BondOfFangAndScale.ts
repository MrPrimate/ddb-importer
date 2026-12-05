import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Bond of Fang and Scale (Drakewarden, level 7). Resistance to the Draconic Essence type is the
 * ranger's and stays here, one disabled effect per type with the chosen one enabled. The drake's
 * benefits (Flying Speed, Medium size, Magic Fang's extra Bite damage) ride on the Drake Companion
 * summon, so this feature builds no activity.
 */
export default class BondOfFangAndScale extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbBondOfFangAndScale">
<p><strong>Implementation Details</strong></p>
<p>The drake's Flying Speed, Medium size and Magic Fang damage are applied to it by the summon activity on Drake Companion. Enable the Resistance effect for the Draconic Essence you chose.</p>
</section>`,
    };
  }

  damageTypes() {
    return [
      "acid",
      "cold",
      "fire",
      "lightning",
      "poison",
    ];
  }

  override get effects(): IDDBEffectHint[] {

    const activeType = this.ddbParser.isMuncher
      ? null
      : this.ddbParser._chosen?.find((a) =>
        utils.nameString(a.label).endsWith(" Resistance"),
      )?.label?.split(" Resistance")[0].toLowerCase() ?? "";

    return this.damageTypes().map((type) => {
      return {
        name: ` Bond of Fang and Scale, Resistance: ${utils.capitalize(type)}`,
        // all passive, only the chosen essence's enabled, so a re-summon in another essence is a toggle
        options: {
          transfer: true,
          disabled: !activeType?.includes(type),
        },
        changes: [
          DDBEnricherData.ChangeHelper.damageResistanceChange(type),
        ],
      };
    });
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
