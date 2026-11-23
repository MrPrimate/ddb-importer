import DDBEnricherData from "../data/DDBEnricherData";

export default class HuntersMark extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        name: "Cast",
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageTypes = this.is2014
      ? DDBEnricherData.allDamageTypes()
      : ["force"];

    const hasFoeSlayer = this.is2024 && this.hasClassFeature({ featureName: "Foe Slayer", className: "Ranger" });
    const denomination = hasFoeSlayer
      ? 10
      : 6;

    return [
      {
        init: {
          name: "Bonus Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDuration: true,
          durationOverride: { units: "inst", concentration: false },
          allowCritical: true,
          generateDamage: true,
          generateSave: false,
          generateConsumption: false,
          noSpellslot: true,
          onsave: false,
          noeffect: true,
          activationOverride: { type: "special", condition: "When you hit creature with attack" },
          // a higher slot lengthens the concentration, not the damage
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination, types: damageTypes, scalingMode: "none" })],
        },
      },
      {
        duplicate: true,
        overrides: {
          name: "Move Hunter's Mark",
          noConsumeTargets: true,
          removeSpellSlotConsume: true,
          data: {
            // joins the running concentration instead of restarting it (ConcentrationFollowUp)
            flags: { ddbimporter: { joinConcentration: true } },
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const hasFoeSlayer = this.is2024 && this.hasClassFeature({ featureName: "Foe Slayer", className: "Ranger" });
    const markBonus = this.is2014
      ? `bonus=1d6; effectOriginTokenId === tokenId && hasAttack;`
      : `bonus=1d${hasFoeSlayer ? 10 : 6}[force]; effectOriginTokenId === tokenId && hasAttack;`;
    return [
      {
        name: "Hunter's Mark: Marked",
        statuses: ["Marked"],
        daeChanges: [
          // DDBMacros.generateSourceUpdateMacroChange({
          //   macroType: "spell",
          //   macroName: "huntersMark.js",
          //   document: this.data,
          // }),
          DDBEnricherData.ChangeHelper.customChange("Hunter's Mark", 20, "flags.dae.onUpdateSource"),
        ],
        ac5eChanges: [
          // the marked target grants the caster bonus damage on attacks
          DDBEnricherData.ChangeHelper.ac5eChange(markBonus, 20, "flags.automated-conditions-5e.grants.damage.bonus"),
        ],
        options: {
          durationSeconds: 3600,
        },
      },
      {
        daeOnly: true,
        midiOnly: true,
        name: "Hunter's Mark (Automation)",
        damageBonusMacroChanges: [
          { macroType: "spell", macroName: "huntersMark.js", document: this.data },
        ],
        daeChanges: this.is2014
          ? []
          : [
            DDBEnricherData.ChangeHelper.unsignedAddChange("force", 20, "flags.dae.huntersMark.damageType"),
          ],
        options: {
          transfer: true,
          // the midi automation effect runs until the macro clears it
          expiry: null,
        },
        data: {
          duration: {
            "value": null,
            "units": "seconds",
          },
        },
      },
    ];
  }

  override get setMidiOnUseMacroFlag(): IDDBSetMidiOnUseMacroFlag {
    return {
      type: "spell",
      name: "huntersMark.js",
      triggerPoints: ["preItemRoll"],
    };
  }

  override get itemMacro(): IDDBItemMacro {
    return {
      type: "spell",
      name: "huntersMark.js",
    };
  }


}
