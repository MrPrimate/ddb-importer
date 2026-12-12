import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemUses, setItemCastDetails, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { damagePatch, itemUsesTarget } from "../data/ActivityShapes";

/**
 * Radiant War Pick (The Griffon's Saddlebag: Book Two): a +1 war pick (DDB's) whose hits deal an extra
 * 1d8 radiant (a passive enchantment's damage rule on the pick's attacks, while attuned, in place of
 * DDB's restricted attack), maximised against
 * shapechangers and undead: AC5e maximises the radiant roll; the macro activity works it out for
 * tables without AC5e. Once per dawn, an action and a use of your Channel Divinity (spent by hand)
 * cast moonbeam (6th-level version) or sunbeam, save DC 16, sharing the one use. A command word
 * lights it (bright 20 feet, dim 20 more).
 */
export default class RadiantWarPick extends WeaponProperties {

  static LIGHT = "Holy Glow";

  override get activity(): IDDBActivityData {
    return {
      noeffect: true,
      data: {
        damage: damagePatch({ includeBase: true, parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.maximumDamageActivity({
        condition: "When you hit a shapechanger or Undead",
        parameters: { title: "Maximum Radiant Damage", thisItem: true, damageTypes: ["radiant"] },
      }),
      itemFeature(RadiantWarPick.LIGHT, {
        activationType: "action",
        condition: "Speak the command word: the war pick sheds light. Speak it again (delete the effect) to put the light out",
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    // shapechanger is a subtype, which AC5e keeps as the whole subtype text ("human, shapechanger")
    const opponent = "(opponentActor.creatureType.join(',').includes('shapechanger') || opponentActor.creatureType.includes('undead'))";
    return [
      weaponDamageEnchantment("Radiant War Pick: Radiant Damage", [weaponDamageBonus(this, "1d8[radiant]")], {
        description: "While you are attuned, the war pick deals an extra 1d8 radiant damage to any target it hits.",
      }),
      DDBEnricherData.maximumDamageEffect({
        name: "Radiant War Pick: Shapechangers and Undead",
        description: "The extra Radiant damage is maximized against shapechangers and Undead.",
        condition: `${helper.ac5eSelfItemCondition()} && ${opponent}`,
        addTo: "radiant",
      }),
      {
        name: "Radiant War Pick: Holy Glow",
        activityMatch: RadiantWarPick.LIGHT,
        tokenChanges: [
          helper.upgradeChange(20, 20, "token.light.bright"),
          helper.upgradeChange(40, 20, "token.light.dim"),
        ],
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Bright light in a 20-foot radius and dim light for an additional 20 feet." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // the two casts share one use a dawn
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    const activation = { type: "action" as const, value: 1, condition: "While holding the war pick: expend a use of your Channel Divinity (by hand). Moonbeam or sunbeam, once between them each dawn" };
    setItemCastDetails(this.data, {
      Moonbeam: { activation, dc: 16, level: 6 },
      Sunbeam: { activation, dc: 16 },
    });
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast") continue;
      activity.uses = { spent: 0, max: "", recovery: [] };
      foundry.utils.setProperty(activity, "consumption.targets", [itemUsesTarget()]);
    }
  }

}
