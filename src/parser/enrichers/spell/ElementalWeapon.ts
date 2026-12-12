import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { weaponRestrictions } from "../data/ActivityShapes";

export default class ElementalWeapon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        restrictions: weaponRestrictions(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      { type: "acid", img: "icons/magic/acid/dissolve-bone-white.webp" },
      { type: "cold", img: "icons/magic/water/barrier-ice-crystal-wall-jagged-blue.webp" },
      { type: "fire", img: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp" },
      { type: "lightning", img: "icons/magic/lightning/bolt-strike-blue.webp" },
      { type: "thunder", img: "icons/magic/sonic/explosion-shock-wave-teal.webp" },
    ].map((element) => {
      return [
        { bonus: "1", min: null, max: 4 },
        { bonus: "2", min: 5, max: 6 },
        { bonus: "3", min: 7, max: null },
      ].map((data) => {
        return {
          type: "enchant",
          name: `Elemental Weapon: ${utils.capitalize(element.type)} +${data.bonus}`,
          // the bonus is to attack rolls only, so it is not the weapon's magical bonus (which also adds to damage)
          magicalBonus: {
            makeMagical: true,
            bonus: null,
            nameAddition: `+${data.bonus}`,
          },
          options: {
            description: `This weapon has become a magic weapon with a +${data.bonus} bonus to attack rolls. It also deals ${data.bonus}d4 extra ${element.type} damage.`,
          },
          data: {
            img: element.img,
            flags: {
              ddbimporter: {
                effectIdLevel: {
                  min: data.min,
                  max: data.max,
                },
              },
            },
          },
          changes: [
            DDBEnricherData.ChangeHelper.unsignedAddChange(data.bonus, 20, "system.attack.bonus"),
            DDBEnricherData.ChangeHelper.unsignedAddChange(`[["${data.bonus}d4[${element.type}]", "${element.type}"]]`, 20, "system.damage.parts"),
          ],
        } as IDDBEffectHint;
      });
    }).flat();
  }

}
